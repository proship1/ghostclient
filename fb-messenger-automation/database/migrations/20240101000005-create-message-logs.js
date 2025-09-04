'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('message_logs', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true
      },
      conversation_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'conversations',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      message_text: {
        type: Sequelize.TEXT,
        allowNull: false
      },
      direction: {
        type: Sequelize.ENUM('inbound', 'outbound'),
        allowNull: false
      },
      message_type: {
        type: Sequelize.ENUM('text', 'image', 'video', 'audio', 'file'),
        defaultValue: 'text'
      },
      automation_triggered: {
        type: Sequelize.BOOLEAN,
        defaultValue: false
      },
      sequence_step: {
        type: Sequelize.INTEGER,
        allowNull: true
      },
      fb_message_id: {
        type: Sequelize.STRING,
        allowNull: true
      },
      delivery_status: {
        type: Sequelize.ENUM('sent', 'delivered', 'read', 'failed'),
        defaultValue: 'sent'
      },
      metadata: {
        type: Sequelize.JSON,
        defaultValue: {}
      },
      sent_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.NOW
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW
      }
    });

    await queryInterface.addIndex('message_logs', ['conversation_id']);
    await queryInterface.addIndex('message_logs', ['conversation_id', 'sent_at']);
    await queryInterface.addIndex('message_logs', ['fb_message_id']);
  },

  down: async (queryInterface) => {
    await queryInterface.dropTable('message_logs');
  }
};