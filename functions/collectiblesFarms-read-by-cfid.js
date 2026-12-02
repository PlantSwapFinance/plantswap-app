const { handlers } = require('./db/repo')

exports.handler = handlers('collectiblesFarms').readBy('cfId')
