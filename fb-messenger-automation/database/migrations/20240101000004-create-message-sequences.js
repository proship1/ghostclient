'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('message_sequences', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true
      },
      client_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'clients',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      name: {
        type: Sequelize.STRING,
        allowNull: false
      },
      messages: {
        type: Sequelize.JSON,
        allowNull: false,
        defaultValue: []
      },
      timers: {
        type: Sequelize.JSON,
        allowNull: false,
        defaultValue: []
      },
      is_default: {
        type: Sequelize.BOOLEAN,
        defaultValue: false
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        defaultValue: true
      },
      final_action: {
        type: Sequelize.ENUM('none', 'block', 'notify'),
        defaultValue: 'block'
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

    await queryInterface.addIndex('message_sequences', ['client_id']);
    await queryInterface.addIndex('message_sequences', ['client_id', 'is_default']);
  },

  down: async (queryInterface) => {
    await queryInterface.dropTable('message_sequences');
  }
};