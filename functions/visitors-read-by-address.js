const { handlers } = require('./db/repo')

exports.handler = handlers('visitors').readBy('address')
