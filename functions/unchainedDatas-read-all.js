const { handlers } = require('./db/repo')

exports.handler = handlers('unchainedDatas').readAll
