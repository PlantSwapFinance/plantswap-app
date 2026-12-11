const { handlers } = require('./db/repo')

exports.handler = handlers('usersTypes').readAll
