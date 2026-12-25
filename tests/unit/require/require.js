define([
	'intern!object',
	'intern/chai!assert',
	'require'
], function (
	registerSuite,
	assert,
	require
) {

	registerSuite({
		name: 'dojo/require',

		afterEach: function () {
			window.modA = undefined;
			window.modB = undefined;
			window.modC = undefined;
		},

		'single legacy module': function () {
			var dfd = this.async();
			require(['../../../require!./support/testModA'], dfd.callback(function () {
				assert.isTrue(window.modA, 'module A should be loaded');
			}));
		},

		'__proto__ config key does not replace loader prototypes': function () {
			var dfd = this.async();
			require(JSON.parse('{"__proto__":{"polluted":"yes"},' +
				'"map":{"__proto__":{"polluted":"yes"}},' +
				'"paths":{"__proto__":{"polluted":"yes"}},"normalKey":"ok"}'),
				[], dfd.callback(function () {
					assert.isUndefined(require.rawConfig.polluted);
					assert.isUndefined(require.map.polluted);
					assert.isUndefined(require.paths.polluted);
					assert.strictEqual(require.rawConfig.normalKey, 'ok');
					assert.isUndefined({}.polluted);
				}));
		},

		'multiple legacy module': function () {
			var dfd = this.async();
			require(['../../../require!./support/testModB,./support/testModC'], dfd.callback(function () {
				assert.isTrue(window.modB, 'module B should be loaded');
				assert.isTrue(window.modC, 'module C should be loaded');
			}));
		}
	});
});
