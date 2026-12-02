const { handlers } = require('./db/repo')

exports.handler = handlers('unchainedLogDatas').readAll
