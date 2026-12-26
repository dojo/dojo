define(function (require) {
	var nodeModule = {};
	return {
		dependency: require("./dependency"),
		member: nodeModule.require && nodeModule.require("./member")
	};
});
