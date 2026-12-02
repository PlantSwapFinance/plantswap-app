const { handlers } = require('./db/repo')

exports.handler = handlers('pages').readBy('pageId')
