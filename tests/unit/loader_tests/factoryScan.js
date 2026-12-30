define([
	'require',
	'intern!object',
	'intern/chai!assert'
], function (require, registerSuite, assert) {
	registerSuite({
		name: 'dojo/loader_tests/factoryScan',

		'member require calls are not dependencies': function () {
			var dfd = this.async();
			require([ '../support/factoryScan/module' ], dfd.callback(function (module) {
				assert.strictEqual(module.dependency.name, 'dependency');
				assert.isUndefined(module.member);
				assert.throws(function () {
					require('../support/factoryScan/member');
				});
			}));
		}
	});
});
