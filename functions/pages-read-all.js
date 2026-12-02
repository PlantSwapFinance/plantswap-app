const { handlers } = require('./db/repo')

exports.handler = handlers('pages').readAll
