const { handlers } = require('./db/repo')

exports.handler = handlers('collectiblesFarms').read
