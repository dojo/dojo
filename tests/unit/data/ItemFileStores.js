define([
	'intern!object',
	'intern/chai!assert',
	'../../../data/ItemFileReadStore',
	'../../../data/ItemFileWriteStore'
], function (registerSuite, assert, ItemFileReadStore, ItemFileWriteStore) {
	registerSuite({
		name: 'dojo/data/ItemFileStores',

		'filter with unowned __proto__/toString/constructor query keys matches nothing': function () {
			var store = new ItemFileReadStore({
				data: { identifier: 'id', items: [{ id: 1, source: 'foo' }] }
			});
			var def = this.async();
			store.fetch({
				onComplete: def.callback(function (items) {
					['{"__proto__":"abc","source":"foo"}', '{"toString":"abc"}', '{"constructor":123}'].forEach(function (q) {
						store.filter({ query: JSON.parse(q) }, items, function (matched) {
							assert.strictEqual(matched.length, 0, q);
						});
					});
					// a normal query still matches
					store.filter({ query: { source: 'foo' } }, items, function (matched) {
						assert.strictEqual(matched.length, 1);
					});
				}),
				onError: def.reject
			});
		},

		'filter matches an own toString attribute': function () {
			var store = new ItemFileReadStore({
				data: { identifier: 'id', items: [{ id: 1, toString: 'abc' }, { id: 2, toString: 'xyz' }] }
			});
			var def = this.async();
			store.fetch({
				onComplete: def.callback(function (items) {
					store.filter({ query: { toString: 'abc' } }, items, function (matched) {
						assert.strictEqual(matched.length, 1);
						assert.strictEqual(store.getValue(matched[0], 'id'), 1);
					});
				}),
				onError: def.reject
			});
		},

		'save with __proto__ attribute keeps other attributes': function () {
			var store = new ItemFileWriteStore({
				data: {
					identifier: 'id',
					items: [{ id: '1', name: 'ok' },
						JSON.parse('{"id":"2","__proto__":"polluted"}')]
				}
			});
			var def = this.async();
			store.fetch({
				onComplete: def.callback(function () {
					var saved = JSON.parse(store._getNewFileContentString());
					assert.strictEqual(saved.items.length, 2);
					assert.strictEqual(saved.items[0].name, 'ok');
					assert.strictEqual(saved.items[1].id, '2');
					assert.isUndefined({}.polluted);
				}),
				onError: def.reject
			});
		},

		'hasAttribute/getValues ignore unowned __proto__/toString/constructor': function () {
			var store = new ItemFileReadStore({
				data: { identifier: 'id', items: [{ id: 1, source: 'foo' }] }
			});
			var def = this.async();
			store.fetch({
				onComplete: def.callback(function (items) {
					['__proto__', 'toString', 'constructor'].forEach(function (attribute) {
						assert.isFalse(store.hasAttribute(items[0], attribute), attribute);
						assert.deepEqual(store.getValues(items[0], attribute), [], attribute);
					});
					assert.isTrue(store.hasAttribute(items[0], 'source'));
					assert.deepEqual(store.getValues(items[0], 'source'), ['foo']);
				}),
				onError: def.reject
			});
		},

		'an item with the identity __proto__ can be deleted, changed and restored': function () {
			// attributes named like the identities of other items
			function createStore(id) {
				return new ItemFileWriteStore({
					data: {
						identifier: 'id',
						items: [{ id: '1', name: 'one' }, { id: '2', name: 'two' },
							{ id: id, name: 'crafted', 1: 'a', 2: 'b' }]
					}
				});
			}
			function getItem(store, id) {
				var found;
				store.fetch({
					query: { id: id },
					onItem: function (item) {
						found = item;
					}
				});
				return found;
			}
			function keys(map) {
				var result = [];
				for (var key in map) {
					result.push(key);
				}
				return result;
			}

			['__proto__', 'constructor', 'plain'].forEach(function (id) {
				var store = createStore(id);

				store.deleteItem(getItem(store, id));
				assert.deepEqual(keys(store._pending._deletedItems), [id], id);
				assert.isFalse(store.isDirty(getItem(store, '1')), id);
				store.revert();
				assert.isFalse(store.isDirty(), id);
				assert.strictEqual(store.getValue(getItem(store, id), 'name'), 'crafted', id);
				assert.strictEqual(store.getValue(getItem(store, '1'), 'name'), 'one', id);

				var item = getItem(store, id);
				assert.isFalse(store.isDirty(item), id);
				store.setValue(item, 'name', 'changed');
				assert.isTrue(store.isDirty(item), id);
				assert.deepEqual(keys(store._pending._modifiedItems), [id], id);
				store.revert();
				assert.strictEqual(getItem(store, id), item, id);
				assert.strictEqual(store.getValue(item, 'name'), 'crafted', id);
				assert.deepEqual(keys({}), [], id);
			});
		},

		'reverting a deletion does not write to Object.prototype': function () {
			var store = new ItemFileWriteStore({
				data: {
					identifier: 'id',
					items: [{ id: 'parent', child: { id: '__proto__', name: 'child' } }]
				}
			});
			var parent;
			store.fetch({
				query: { id: 'parent' },
				onItem: function (item) {
					parent = item;
				}
			});
			var added = [];
			store.deleteItem(parent);
			store.revert();
			for (var key in {}) {
				added.push(key);
				delete Object.prototype[key];
			}
			assert.deepEqual(added, []);
			assert.deepEqual(store.getValue(parent, 'child')[store._reverseRefMap], { parent: { child: true } });
		}
	});
});
