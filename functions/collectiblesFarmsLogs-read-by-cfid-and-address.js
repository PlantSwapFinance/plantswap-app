const { handlers } = require('./db/repo')

exports.handler = handlers('collectiblesFarmsLogs').readBy('cfId', 'address')
