module.exports = (sequelize, DataTypes) => {
  const MessageLog = sequelize.define('MessageLog', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    conversationId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'conversation_id',
      references: {
        model: 'conversations',
        key: 'id'
      }
    },
    messageText: {
      type: DataTypes.TEXT,
      allowNull: false,
      field: 'message_text'
    },
    direction: {
      type: DataTypes.ENUM('inbound', 'outbound'),
      allowNull: false
    },
    messageType: {
      type: DataTypes.ENUM('text', 'image', 'video', 'audio', 'file'),
      defaultValue: 'text',
      field: 'message_type'
    },
    automationTriggered: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      field: 'automation_triggered'
    },
    sequenceStep: {
      type: DataTypes.INTEGER,
      field: 'sequence_step'
    },
    fbMessageId: {
      type: DataTypes.STRING,
      field: 'fb_message_id'
    },
    deliveryStatus: {
      type: DataTypes.ENUM('sent', 'delivered', 'read', 'failed'),
      defaultValue: 'sent',
      field: 'delivery_status'
    },
    metadata: {
      type: DataTypes.JSON,
      defaultValue: {}
    },
    sentAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      field: 'sent_at'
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
    tableName: 'message_logs',
    timestamps: true,
    underscored: true,
    indexes: [
      {
        fields: ['conversation_id', 'sent_at']
      }
    ]
  });

  MessageLog.associate = (models) => {
    MessageLog.belongsTo(models.Conversation, {
      foreignKey: 'conversationId',
      as: 'conversation'
    });
  };

  return MessageLog;
};