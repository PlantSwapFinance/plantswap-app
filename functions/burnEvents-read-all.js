const { handlers } = require('./db/repo')

exports.handler = handlers('burnEvents').readAll
