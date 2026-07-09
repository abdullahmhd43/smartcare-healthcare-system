const bcrypt = require('bcryptjs');
const hash = 'NEW_HASH_HERE';
bcrypt.compare('Admin@123', hash).then(r => console.log('Match:', r));