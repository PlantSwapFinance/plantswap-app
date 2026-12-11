const { handlers } = require('./db/repo')

exports.handler = handlers('users').readBy('email')
