const { handlers } = require('./db/repo')

exports.handler = handlers('usernames').readBy('username')
