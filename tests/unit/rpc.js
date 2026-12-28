define([
	'require',
	'intern!object',
	'intern/chai!assert',
	'../../rpc/JsonService',
	'../../rpc/JsonpService',
	'../../rpc/RpcService',
	'../../_base/array',
	'dojo/_base/array'
], function (require, registerSuite, assert, JsonService, JsonpService, RpcService, array1, array2) {
	assert.notStrictEqual(array1, array2);
	registerSuite({
		name: 'dojo/rpc',

		'JsonService': {
			'echo': function () {
				var testSmd = {
					serviceURL: '/__services/rpc/json',
					methods: [{
						name: 'myecho',
						parameters: [{
							name: 'somestring',
							type: 'STRING'
						}]
					}]
				};

				var svc = new JsonService(testSmd);
				return svc.myecho('RPC TEST').then(function (result) {
					assert.strictEqual(result, '<P>RPC TEST</P>');
				});
			},

			'empty param': function () {
				var testSmd = {
					serviceURL: '/__services/rpc/json',
					methods: [{ name: 'contentB' }]
				};

				var svc = new JsonService(testSmd);
				return svc.contentB().then(function (result) {
					assert.strictEqual(result, '<P>Content B</P>');
				});
			},

			'SMD loading': function () {
				var svc = new JsonService(require.toUrl('./rpc/support/testClass.smd'));
				assert.strictEqual(svc.smd.objectName, 'testClass');
			},

			'SMD string': function () {
				var svc = new JsonService({ smdStr: '{objectName: "testClass", methods: []}' });
				assert.strictEqual(svc.smd.objectName, 'testClass');
			}
		},

		'RpcService processSmd skips __proto__ method': function () {
			var svc = new RpcService();
			svc.processSmd({ methods: [
				{ name: '__proto__', parameters: [] },
				{ name: 'ok', parameters: [] }
			] });
			assert.isFunction(svc.processSmd);
			assert.isFunction(svc.ok);
		},

		'JsonpService': function () {
			var testSmd = {
				methods: [{
					name: 'jsonp',
					serviceURL: '/__services/rpc/jsonp',
					parameters: [{
						name: 'query',
						type: 'STRING'
					}]
				}]
			};

			var svc = new JsonpService(testSmd);
			return svc.jsonp({ query: 'dojotoolkit' }).then(function (result) {
				assert.strictEqual(result.url, 'dojotoolkit.org/');
			});
		}
	});
});
