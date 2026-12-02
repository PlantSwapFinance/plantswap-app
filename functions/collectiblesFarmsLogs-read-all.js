const { handlers } = require('./db/repo')

exports.handler = handlers('collectiblesFarmsLogs').readAll
