const { handlers } = require('./db/repo')

exports.handler = handlers('usersAccess').readBy('userId')
