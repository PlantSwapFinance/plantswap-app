const { handlers } = require('./db/repo')

exports.handler = handlers('collectiblesFarmsBags').readBy('address')
