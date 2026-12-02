const { handlers } = require('./db/repo')

exports.handler = handlers('pagesAccess').readBy('pageId')
