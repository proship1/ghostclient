module.exports = (sequelize, DataTypes) => {
  const MessageSequence = sequelize.define('MessageSequence', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    clientId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'client_id',
      references: {
        model: 'clients',
        key: 'id'
      }
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false
    },
    messages: {
      type: DataTypes.JSON,
      allowNull: false,
      defaultValue: [],
      validate: {
        isArray(value) {
          if (!Array.isArray(value)) {
            throw new Error('Messages must be an array');
          }
        }
      }
    },
    timers: {
      type: DataTypes.JSON,
      allowNull: false,
      defaultValue: [],
      validate: {
        isArray(value) {
          if (!Array.isArray(value)) {
            throw new Error('Timers must be an array');
          }
        }
      }
    },
    isDefault: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      field: 'is_default'
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      field: 'is_active'
    },
    finalAction: {
      type: DataTypes.ENUM('none', 'block', 'notify'),
      defaultValue: 'block',
      field: 'final_action'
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
    tableName: 'message_sequences',
    timestamps: true,
    underscored: true,
    hooks: {
      beforeCreate: async (sequence, options) => {
        if (sequence.isDefault) {
          await MessageSequence.update(
            { isDefault: false },
            { where: { clientId: sequence.clientId } }
          );
        }
      },
      beforeUpdate: async (sequence, options) => {
        if (sequence.changed('isDefault') && sequence.isDefault) {
          await MessageSequence.update(
            { isDefault: false },
            { where: { 
              clientId: sequence.clientId,
              id: { [sequelize.Sequelize.Op.ne]: sequence.id }
            }}
          );
        }
      }
    }
  });

  MessageSequence.associate = (models) => {
    MessageSequence.belongsTo(models.Client, {
      foreignKey: 'clientId',
      as: 'client'
    });
  };

  return MessageSequence;
};