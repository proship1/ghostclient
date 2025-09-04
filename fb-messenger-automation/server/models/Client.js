const bcrypt = require('bcryptjs');

module.exports = (sequelize, DataTypes) => {
  const Client = sequelize.define('Client', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: {
        isEmail: true
      }
    },
    passwordHash: {
      type: DataTypes.STRING,
      allowNull: false,
      field: 'password_hash'
    },
    businessName: {
      type: DataTypes.STRING,
      allowNull: true,
      field: 'business_name'
    },
    globalPause: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      field: 'global_pause'
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      field: 'is_active'
    },
    lastLoginAt: {
      type: DataTypes.DATE,
      field: 'last_login_at'
    },
    createdAt: {
      type: DataTypes.DATE,
      field: 'created_at'
    },
    updatedAt: {
      type: DataTypes.DATE,
      field: 'updated_at'
    }
  }, {
    tableName: 'clients',
    timestamps: true,
    underscored: true,
    hooks: {
      beforeCreate: async (client) => {
        if (client.passwordHash) {
          client.passwordHash = await bcrypt.hash(client.passwordHash, 10);
        }
      },
      beforeUpdate: async (client) => {
        if (client.changed('passwordHash')) {
          client.passwordHash = await bcrypt.hash(client.passwordHash, 10);
        }
      }
    }
  });

  Client.prototype.validatePassword = async function(password) {
    return await bcrypt.compare(password, this.passwordHash);
  };

  Client.prototype.toJSON = function() {
    const values = Object.assign({}, this.get());
    delete values.passwordHash;
    return values;
  };

  Client.associate = (models) => {
    Client.hasMany(models.FacebookPage, {
      foreignKey: 'clientId',
      as: 'facebookPages'
    });
    Client.hasMany(models.MessageSequence, {
      foreignKey: 'clientId',
      as: 'messageSequences'
    });
  };

  return Client;
};