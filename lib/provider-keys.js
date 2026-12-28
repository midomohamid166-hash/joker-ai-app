"use strict";
// Compatibility entry point for the main app. The only process.env credential reader
// lives in server/lib/provider-keys.cjs and is shared by both deployments.
module.exports = require("../server/lib/provider-keys.cjs");
