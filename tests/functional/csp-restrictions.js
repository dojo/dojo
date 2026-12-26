define([
	'require',
	'intern!object',
	'intern/chai!assert'
], function (require, registerSuite, assert) {
	/* global runLater */
	registerSuite({
		name: 'csp-restrictions',

		before: function () {
			return this.get('remote')
				.get(require.toUrl('./csp-restrictions.html'))
				.setExecuteAsyncTimeout(5000)
				.executeAsync(function (done) {
					// not support/ready: pollUntil uses the Function constructor, which the page's policy may block
					(function wait() {
						if (window.ready) {
							done();
						}
						else {
							setTimeout(wait, 50);
						}
					})();
				});
		},

		'dojo.fromJson parses JSON5': function () {
			return this.get('remote')
				.executeAsync(function (done) {
					runLater(function () {
						var json = require('dojo/_base/json');
						return [
							json.fromJson('{a: 1, \'b\': [2, 3,], /* c */ "d": null}'),
							json.fromJson(null)
						];
					}, done);
				})
				.then(function (result) {
					assert.deepEqual(result, { value: [ { a: 1, b: [ 2, 3 ], d: null }, null ] });
				});
		},

		'dojo.fromJson rejects expressions': function () {
			return this.get('remote')
				.executeAsync(function (done) {
					runLater(function () {
						return require('dojo/_base/json').fromJson('{x: 1 + 1}');
					}, done);
				})
				.then(function (result) {
					assert.match(result.error, /^SyntaxError: /);
				});
		},

		'dojo/_base/xhr json content handler': function () {
			return this.get('remote')
				.executeAsync(function (done) {
					runLater(function () {
						var handlers = require('dojo/_base/xhr').contentHandlers;
						return [
							handlers.json({ responseText: '{ "foo": "bar", "baz": [1, null] }' }),
							handlers.json({ responseText: '{}&&{ "foo": "bar" }' }),
							handlers.json({ responseText: '' })
						];
					}, done);
				})
				.then(function (result) {
					assert.deepEqual(result, { value: [ { foo: 'bar', baz: [ 1, null ] }, { foo: 'bar' }, null ] });
				});
		},

		'dojo/_base/xhr json-comment content handlers': function () {
			return this.get('remote')
				.executeAsync(function (done) {
					runLater(function () {
						var handlers = require('dojo/_base/xhr').contentHandlers;
						var responseText = '\tblag\n/*{ "foo": "bar" }*/\n\r\t\r';
						return [
							handlers['json-comment-filtered']({ responseText: responseText }),
							handlers['json-comment-optional']({ responseText: responseText })
						];
					}, done);
				})
				.then(function (result) {
					assert.deepEqual(result, { value: [ { foo: 'bar' }, { foo: 'bar' } ] });
				});
		},

		'dojo/rpc/JsonService SMD string': function () {
			return this.get('remote')
				.executeAsync(function (done) {
					runLater(function () {
						var JsonService = require('dojo/rpc/JsonService');
						return new JsonService({ smdStr: '{objectName: "testClass", methods: []}' }).smd.objectName;
					}, done);
				})
				.then(function (result) {
					assert.deepEqual(result, { value: 'testClass' });
				});
		},

		'dojo.eval': function () {
			return this.get('remote')
				.executeAsync(function (done) {
					runLater(function () {
						return require('dojo/_base/kernel').eval('1');
					}, done);
				})
				.then(function (result) {
					assert.deepEqual(result, { error: 'Error: dojo.eval is not available with has("csp-restrictions")' });
				});
		},

		'dojo/request/script checkString': function () {
			return this.get('remote')
				.executeAsync(function (done) {
					// from a timer, as in runLater
					setTimeout(function () {
						require('dojo/request/script').get('/__services/request/script', {
							query: { checkString: 'myTasks' },
							checkString: 'myTasks',
							timeout: 2000
						}).then(function () {
							done({ value: window.myTasks });
						}, function (error) {
							done({ error: error.name + ': ' + error.message });
						});
					});
				})
				.then(function (result) {
					assert.deepEqual(result, { value: [ 'Take out trash.', 'Do dishes.', 'Brush teeth.' ] });
				});
		},

		'dojo/request/iframe': function () {
			return this.get('remote')
				.executeAsync(function (done) {
					// from a timer, as in runLater
					setTimeout(function () {
						require('dojo/request/iframe').get('/__services/request/iframe', {
							query: { type: 'text' },
							timeout: 2000
						}).then(function (value) {
							done({ value: value });
						}, function (error) {
							done({ error: error.name + ': ' + error.message });
						});
					});
				})
				.then(function (result) {
					assert.deepEqual(result, { value: 'iframe succeeded' });
				});
		},

		// the bundles of a locale other than the page's are loaded synchronously, by getLocalization

		'dojo/number and dojo/date/locale in another locale': function () {
			return this.get('remote')
				.executeAsync(function (done) {
					runLater(function () {
						return [
							require('dojo/number').format(1234.5, { locale: 'es' }),
							require('dojo/date/locale').format(new Date(2026, 11, 26), {
								selector: 'date',
								formatLength: 'long',
								locale: 'fr'
							})
						];
					}, done);
				})
				.then(function (result) {
					assert.deepEqual(result, { value: [ '1.234,5', '26 d\u00e9cembre 2026' ] });
				});
		},

		'dojo/i18n bundle formats': function () {
			return this.get('remote')
				.executeAsync(function (done) {
					runLater(function () {
						var i18n = require('dojo/i18n');
						var values = [ 'amd', 'built', 'legacy' ].map(function (name) {
							var bundle = i18n.getLocalization('tests/functional/support', name, 'en-us');
							return [ bundle.text, bundle[1000], bundle.list ];
						});
						// a bundle that is not data is not read
						values.push('text' in i18n.getLocalization('tests/functional/support', 'code', 'en-us'));
						return values;
					}, done);
				})
				.then(function (result) {
					assert.deepEqual(result, { value: [
						[ 'define({ 1: "(a)" }); // b', 'number', [ '(c) d' ] ],
						[ 'it\'s built', true, [ 'a', 'b\'s' ] ],
						[ 'legacy', false, [] ],
						false
					] });
				});
		}
	});
});
