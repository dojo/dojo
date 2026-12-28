define([
	'require',
	'intern!object',
	'intern/chai!assert',
	'dojo/json',
	'../../cache'
], function (require, registerSuite, assert, JSON, cache) {
	registerSuite({
		name: 'dojo/text',

		'cache does not return Object.prototype members': function () {
			// object-module variant: key is exactly 'toString', never stored.
			// Pre-fix this returned Object.prototype.toString; post-fix it
			// attempts a fetch and returns undefined synchronously.
			var result = cache({ toString: function () { return 'toString'; } });
			assert.isUndefined(result);
		},

		'no X-Requested-With header': function () {
			var dfd = this.async();

			require([ '../../text!/__services/request/xhr' ], dfd.callback(function (data) {
				data = JSON.parse(data);
				assert.ok(typeof data.headers['x-requested-with'] === 'undefined');
			}));
		}
	});
});
