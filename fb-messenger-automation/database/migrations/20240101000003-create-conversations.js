'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('conversations', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true
      },
      page_id: {
        type: Sequelize.STRING,
        allowNull: false,
        references: {
          model: 'facebook_pages',
          key: 'page_id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      customer_psid: {
        type: Sequelize.STRING,
        allowNull: false
      },
      customer_name: {
        type: Sequelize.STRING,
        allowNull: true
      },
      last_message_at: {
        type: Sequelize.DATE,
        allowNull: false
      },
      last_customer_message_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      last_business_message_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      automation_active: {
        type: Sequelize.BOOLEAN,
        defaultValue: false
      },
      sequence_step: {
        type: Sequelize.INTEGER,
        defaultValue: 0
      },
      is_blocked: {
        type: Sequelize.BOOLEAN,
        defaultValue: false
      },
      conversation_status: {
        type: Sequelize.ENUM('active', 'pending', 'resolved', 'blocked'),
        defaultValue: 'active'
      },
      metadata: {
        type: Sequelize.JSON,
        defaultValue: {}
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

    await queryInterface.addIndex('conversations', ['page_id', 'customer_psid'], {
      unique: true
    });
    await queryInterface.addIndex('conversations', ['last_message_at']);
    await queryInterface.addIndex('conversations', ['automation_active']);
  },

  down: async (queryInterface) => {
    await queryInterface.dropTable('conversations');
  }
};