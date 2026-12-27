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
		}
	});
});
