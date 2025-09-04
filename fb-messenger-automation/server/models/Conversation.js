module.exports = (sequelize, DataTypes) => {
  const Conversation = sequelize.define('Conversation', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    pageId: {
      type: DataTypes.STRING,
      allowNull: false,
      field: 'page_id',
      references: {
        model: 'facebook_pages',
        key: 'page_id'
      }
    },
    customerPsid: {
      type: DataTypes.STRING,
      allowNull: false,
      field: 'customer_psid'
    },
    customerName: {
      type: DataTypes.STRING,
      field: 'customer_name'
    },
    lastMessageAt: {
      type: DataTypes.DATE,
      allowNull: false,
      field: 'last_message_at'
    },
    lastCustomerMessageAt: {
      type: DataTypes.DATE,
      field: 'last_customer_message_at'
    },
    lastBusinessMessageAt: {
      type: DataTypes.DATE,
      field: 'last_business_message_at'
    },
    automationActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      field: 'automation_active'
    },
    sequenceStep: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      field: 'sequence_step'
    },
    isBlocked: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      field: 'is_blocked'
    },
    conversationStatus: {
      type: DataTypes.ENUM('active', 'pending', 'resolved', 'blocked'),
      defaultValue: 'active',
      field: 'conversation_status'
    },
    metadata: {
      type: DataTypes.JSON,
      defaultValue: {}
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
    tableName: 'conversations',
    timestamps: true,
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ['page_id', 'customer_psid']
      }
    ]
  });

  Conversation.associate = (models) => {
    Conversation.belongsTo(models.FacebookPage, {
      foreignKey: 'pageId',
      targetKey: 'pageId',
      as: 'facebookPage'
    });
    Conversation.hasMany(models.MessageLog, {
      foreignKey: 'conversationId',
      as: 'messages'
    });
  };

  return Conversation;
};