const { handlers } = require('./db/repo')

exports.handler = handlers('usersSetting').read
