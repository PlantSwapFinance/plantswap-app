const { handlers } = require('./db/repo')

exports.handler = handlers('transactions').readBy('userId')
