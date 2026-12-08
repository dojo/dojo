define([
	'require',
	'intern!object',
	'intern/chai!assert',
	'../../rpc/JsonService',
	'../../rpc/JsonpService',
	'../../_base/array',
	'dojo/_base/array',
	'dojo/has',
	'dojo/Deferred'
], function (require, registerSuite, assert, JsonService, JsonpService, array1, array2, has, Deferred) {
	var jsonMid = require.toAbsMid('../../_base/json');
	var hasCspRestrictions = has('csp-restrictions');

	/**
	 * Reloads dojo/_base/json with csp-restrictions set to the given value, since the module
	 * gets dojo/json5 only if the flag is set when it loads
	 */
	function reloadJson(cspRestrictions) {
		var dfd = new Deferred();
		has.add('csp-restrictions', cspRestrictions, false, true);
		require.undef(jsonMid);
		require([jsonMid], function () {
			dfd.resolve();
		});
		return dfd.promise;
	}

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
			},

			'csp-restrictions': {
				setup: function () {
					return reloadJson(true);
				},

				teardown: function () {
					return reloadJson(hasCspRestrictions);
				},

				'SMD string': function () {
					assert.throws(function () {
						new JsonService({ smdStr: '{objectName: "test" + "Class"}' });
					}, SyntaxError);
				}
			}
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
