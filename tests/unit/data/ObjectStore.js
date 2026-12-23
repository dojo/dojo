define([
	'intern!object',
	'intern/chai!assert',
	'../../../data/ObjectStore',
	'../../../store/Memory'
], function (registerSuite, assert, ObjectStore, MemoryStore) {
	registerSuite({
		name: 'dojo/data/ObjectStore',

		'.setValue': {
			'sets a normal attribute': function () {
				var memory = new MemoryStore({ data: [{ id: 1, name: 'one' }] });
				var store = new ObjectStore({ objectStore: memory });
				var item = memory.get(1);

				store.setValue(item, 'name', 'uno');

				assert.strictEqual(store.getValue(item, 'name'), 'uno');
			},

			'__proto__ does not replace the item prototype': function () {
				var memory = new MemoryStore({
					data: [{ id: 1, name: 'one', role: 'user' }]
				});
				var store = new ObjectStore({ objectStore: memory });
				var item = memory.get(1);

				store.setValue(item, '__proto__', { role: 'admin', extra: 'forged' });

				assert.strictEqual(store.getValue(item, 'role'), 'user');
				assert.isUndefined(item.extra);
				assert.isUndefined({}.extra);
			}
		}
	});
});
