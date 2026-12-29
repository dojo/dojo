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

		'dojo.fromJson skips a {}&& prefix': function () {
			return this.get('remote')
				.executeAsync(function (done) {
					runLater(function () {
						var json = require('dojo/_base/json');
						return [
							json.fromJson('{}&&{ "a": 1 }'),
							json.fromJson('\n{} && [ 1, "{}&&" ]'),
							json.fromJson('{}')
						];
					}, done);
				})
				.then(function (result) {
					assert.deepEqual(result, { value: [ { a: 1 }, [ 1, '{}&&' ], {} ] });
				});
		},

		'dojo.fromJson rejects expressions after a {}&& prefix': function () {
			return this.get('remote')
				.executeAsync(function (done) {
					runLater(function () {
						return require('dojo/_base/json').fromJson('{}&&{x: 1 + 1}');
					}, done);
				})
				.then(function (result) {
					// about the expression, not about the prefix
					assert.match(result.error, /^SyntaxError: .*'\+'/);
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
							handlers['json-comment-optional']({ responseText: responseText }),
							handlers['json-comment-filtered']({ responseText: '/*{}&&{ "foo": "bar" }*/' }),
							handlers['json-comment-optional']({ responseText: '{}&&{ "foo": "bar" }' })
						];
					}, done);
				})
				.then(function (result) {
					assert.deepEqual(result, { value: [ { foo: 'bar' }, { foo: 'bar' }, { foo: 'bar' }, { foo: 'bar' } ] });
				});
		},

		'dojo/io/iframe JSON with a {}&& prefix': function () {
			return this.get('remote')
				.executeAsync(function (done) {
					// from a timer, as in runLater
					setTimeout(function () {
						require('dojo/io/iframe').send({
							url: require.toUrl('dojo/tests/functional/support/prefixedJson.html'),
							method: 'GET',
							handleAs: 'json',
							timeout: 2000,
							handle: function (response) {
								done(response instanceof Error ?
									{ error: response.name + ': ' + response.message } : { value: response });
							}
						});
					});
				})
				.then(function (result) {
					assert.deepEqual(result, { value: { foo: 'bar' } });
				});
		},

		'dojo/rpc/JsonService SMD string': function () {
			return this.get('remote')
				.executeAsync(function (done) {
					runLater(function () {
						var JsonService = require('dojo/rpc/JsonService');
						return [
							new JsonService({ smdStr: '{objectName: "testClass", methods: []}' }).smd.objectName,
							new JsonService({ smdStr: '{}&&{objectName: "testClass", methods: []}' }).smd.objectName
						];
					}, done);
				})
				.then(function (result) {
					assert.deepEqual(result, { value: [ 'testClass', 'testClass' ] });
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

		'a style given as a string': function () {
			return this.get('remote')
				.executeAsync(function (done) {
					runLater(function () {
						var domAttr = require('dojo/dom-attr');
						var domConstruct = require('dojo/dom-construct');
						var created = domConstruct.create('div', { style: 'position: absolute; width: 10px;' },
							document.body);
						var node = domConstruct.create('div', null, document.body);
						domAttr.set(node, 'style', 'position: absolute; width: 20px;');
						var widths = [ created.offsetWidth, node.offsetWidth ];
						domConstruct.destroy(created);
						domConstruct.destroy(node);
						return widths;
					}, done);
				})
				.then(function (result) {
					// the page's policy makes the browser ignore style attributes
					assert.deepEqual(result, { value: [ 10, 20 ] });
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
		}
	});

	registerSuite({
		name: 'csp-restrictions with data-dojo-config',

		'dojo.js stops and says to use dojoConfig': function () {
			return this.get('remote')
				.get(require.toUrl('./csp-restrictions-attribute.html'))
				.execute(function () {
					return window.errorMessage;
				})
				.then(function (message) {
					assert.match(message, /data-dojo-config is not supported, set dojoConfig/);
				});
		}
	});
});
