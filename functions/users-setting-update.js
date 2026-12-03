const { handlers } = require('./db/repo')

exports.handler = handlers('usersSetting').update
