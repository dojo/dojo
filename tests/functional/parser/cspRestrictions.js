define([
	'require',
	'intern!object',
	'intern/chai!assert',
	'../../support/ready'
], function (require, registerSuite, assert, ready) {
	/* global app, parseWidget */
	registerSuite({
		name: 'dojo/parser - csp-restrictions',

		before: function () {
			return ready(this.get('remote'), require.toUrl('./cspRestrictions.html'))
				.setExecuteAsyncTimeout(5000);
		},

		'JSON5 in an attribute': function () {
			return this.get('remote')
				.executeAsync(function (done) {
					parseWidget('store="{ id: 1 }"', function (widget, count, errors) {
						return [ widget.store, count, errors ];
					}, done);
				})
				.then(function (result) {
					assert.deepEqual(result, [ { id: 1 }, 2, [] ]);
				});
		},

		'name of an object': function () {
			return this.get('remote')
				.executeAsync(function (done) {
					parseWidget('store=" app.store "', function (widget, count, errors) {
						return [ widget.store === app.store, count, errors ];
					}, done);
				})
				.then(function (result) {
					assert.deepEqual(result, [ true, 2, [] ]);
				});
		},

		'name of a function': function () {
			return this.get('remote')
				.executeAsync(function (done) {
					parseWidget('labelFunc="app.getLabel" onClick="app.getLabel"', function (widget, count, errors) {
						return [ widget.labelFunc === app.getLabel, widget.onClick === app.getLabel, count, errors ];
					}, done);
				})
				.then(function (result) {
					assert.deepEqual(result, [ true, true, 2, [] ]);
				});
		},

		'name of a variable that is null': function () {
			return this.get('remote')
				.executeAsync(function (done) {
					parseWidget('store="app.empty"', function (widget, count, errors) {
						return [ widget.store, count, errors ];
					}, done);
				})
				.then(function (result) {
					assert.deepEqual(result, [ null, 2, [] ]);
				});
		},

		'name in a string parameter is text': function () {
			return this.get('remote')
				.executeAsync(function (done) {
					parseWidget('label="app.store"', function (widget, count, errors) {
						return [ widget.label, count, errors ];
					}, done);
				})
				.then(function (result) {
					assert.deepEqual(result, [ 'app.store', 2, [] ]);
				});
		},

		'unknown name': function () {
			return this.get('remote')
				.executeAsync(function (done) {
					parseWidget('store="app.stroe"', function (widget, count, errors) {
						return [ widget.store, count, errors ];
					}, done);
				})
				.then(function (result) {
					assert.deepEqual(result, [
						null, 2, [ 'Error: store=\'app.stroe\' is neither JSON5 nor the name of a global object or ' +
						'function (JSON5: invalid character \'a\' at 1:1)' ]
					]);
				});
		},

		'JSON5 comes before a name': function () {
			return this.get('remote')
				.executeAsync(function (done) {
					parseWidget('store="1"', function (widget, count, errors) {
						return [ widget.store, count, errors ];
					}, done);
				})
				.then(function (result) {
					assert.deepEqual(result, [ 1, 2, [] ]);
				});
		},

		'name of a string': function () {
			return this.get('remote')
				.executeAsync(function (done) {
					parseWidget('store="app.token"', function (widget, count, errors) {
						return [ widget.store, count, errors.length ];
					}, done);
				})
				.then(function (result) {
					assert.deepEqual(result, [ null, 2, 1 ]);
				});
		},

		'expression': function () {
			return this.get('remote')
				.executeAsync(function (done) {
					parseWidget('store="app.getLabel()"', function (widget, count, errors) {
						return [ widget.store, count, errors.length ];
					}, done);
				})
				.then(function (result) {
					assert.deepEqual(result, [ null, 2, 1 ]);
				});
		},

		'data-dojo-props only accepts JSON5': function () {
			return this.get('remote')
				.executeAsync(function (done) {
					parseWidget('data-dojo-props="store: app.store"', function () {}, done);
				})
				.then(function (result) {
					assert.match(result.rejected, /SyntaxError: JSON5.* in data-dojo-props='store: app\.store'/);
				});
		}
	});
});
