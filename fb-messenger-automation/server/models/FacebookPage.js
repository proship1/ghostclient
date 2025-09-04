module.exports = (sequelize, DataTypes) => {
  const FacebookPage = sequelize.define('FacebookPage', {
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
    pageId: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      field: 'page_id'
    },
    pageName: {
      type: DataTypes.STRING,
      allowNull: false,
      field: 'page_name'
    },
    accessToken: {
      type: DataTypes.TEXT,
      allowNull: false,
      field: 'access_token'
    },
    webhookVerified: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      field: 'webhook_verified'
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      field: 'is_active'
    },
    lastWebhookAt: {
      type: DataTypes.DATE,
      field: 'last_webhook_at'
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
    tableName: 'facebook_pages',
    timestamps: true,
    underscored: true
  });

  FacebookPage.associate = (models) => {
    FacebookPage.belongsTo(models.Client, {
      foreignKey: 'clientId',
      as: 'client'
    });
    FacebookPage.hasMany(models.Conversation, {
      foreignKey: 'pageId',
      as: 'conversations'
    });
  };

  return FacebookPage;
};