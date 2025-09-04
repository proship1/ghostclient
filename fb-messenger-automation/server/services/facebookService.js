const axios = require('axios');
const crypto = require('crypto');
const logger = require('../config/logger');

class FacebookService {
  constructor() {
    this.graphApiVersion = process.env.FACEBOOK_GRAPH_API_VERSION || 'v18.0';
    this.baseUrl = `https://graph.facebook.com/${this.graphApiVersion}`;
  }

  verifyWebhookSignature(signature, body) {
    const expectedSignature = crypto
      .createHmac('sha256', process.env.FACEBOOK_APP_SECRET)
      .update(body, 'utf-8')
      .digest('hex');
    
    return signature === `sha256=${expectedSignature}`;
  }

  async sendMessage(pageAccessToken, recipientId, message) {
    try {
      const response = await axios.post(
        `${this.baseUrl}/me/messages`,
        {
          recipient: { id: recipientId },
          message: { text: message },
          messaging_type: 'RESPONSE'
        },
        {
          params: { access_token: pageAccessToken }
        }
      );

      logger.info('Message sent successfully', { 
        recipientId, 
        messageId: response.data.message_id 
      });

      return response.data;
    } catch (error) {
      logger.error('Failed to send Facebook message', {
        error: error.response?.data || error.message,
        recipientId
      });
      throw error;
    }
  }

  async getPageInfo(pageAccessToken) {
    try {
      const response = await axios.get(
        `${this.baseUrl}/me`,
        {
          params: {
            access_token: pageAccessToken,
            fields: 'id,name,picture'
          }
        }
      );
      return response.data;
    } catch (error) {
      logger.error('Failed to get page info', {
        error: error.response?.data || error.message
      });
      throw error;
    }
  }

  async getUserProfile(psid, pageAccessToken) {
    try {
      const response = await axios.get(
        `${this.baseUrl}/${psid}`,
        {
          params: {
            access_token: pageAccessToken,
            fields: 'first_name,last_name,profile_pic'
          }
        }
      );
      return response.data;
    } catch (error) {
      logger.error('Failed to get user profile', {
        error: error.response?.data || error.message,
        psid
      });
      return null;
    }
  }

  async subscribeWebhook(pageId, pageAccessToken) {
    try {
      const response = await axios.post(
        `${this.baseUrl}/${pageId}/subscribed_apps`,
        {
          subscribed_fields: ['messages', 'messaging_postbacks', 'message_deliveries', 'message_reads']
        },
        {
          params: { access_token: pageAccessToken }
        }
      );
      
      logger.info('Webhook subscribed successfully', { pageId });
      return response.data;
    } catch (error) {
      logger.error('Failed to subscribe webhook', {
        error: error.response?.data || error.message,
        pageId
      });
      throw error;
    }
  }

  async exchangeToken(shortLivedToken) {
    try {
      const response = await axios.get(
        `${this.baseUrl}/oauth/access_token`,
        {
          params: {
            grant_type: 'fb_exchange_token',
            client_id: process.env.FACEBOOK_APP_ID,
            client_secret: process.env.FACEBOOK_APP_SECRET,
            fb_exchange_token: shortLivedToken
          }
        }
      );
      return response.data.access_token;
    } catch (error) {
      logger.error('Failed to exchange token', {
        error: error.response?.data || error.message
      });
      throw error;
    }
  }

  async getPageAccessToken(userAccessToken, pageId) {
    try {
      const response = await axios.get(
        `${this.baseUrl}/${pageId}`,
        {
          params: {
            fields: 'access_token',
            access_token: userAccessToken
          }
        }
      );
      return response.data.access_token;
    } catch (error) {
      logger.error('Failed to get page access token', {
        error: error.response?.data || error.message,
        pageId
      });
      throw error;
    }
  }

  async getUserPages(userAccessToken) {
    try {
      const response = await axios.get(
        `${this.baseUrl}/me/accounts`,
        {
          params: {
            access_token: userAccessToken,
            fields: 'id,name,access_token,picture'
          }
        }
      );
      return response.data.data;
    } catch (error) {
      logger.error('Failed to get user pages', {
        error: error.response?.data || error.message
      });
      throw error;
    }
  }

  generateAuthUrl(state) {
    const params = new URLSearchParams({
      client_id: process.env.FACEBOOK_APP_ID,
      redirect_uri: `${process.env.SERVER_URL}/api/facebook/callback`,
      state: state,
      scope: 'pages_messaging,pages_show_list,pages_manage_metadata',
      response_type: 'code'
    });

    return `https://www.facebook.com/${this.graphApiVersion}/dialog/oauth?${params}`;
  }

  async getAccessTokenFromCode(code) {
    try {
      const response = await axios.get(
        `${this.baseUrl}/oauth/access_token`,
        {
          params: {
            client_id: process.env.FACEBOOK_APP_ID,
            client_secret: process.env.FACEBOOK_APP_SECRET,
            redirect_uri: `${process.env.SERVER_URL}/api/facebook/callback`,
            code: code
          }
        }
      );
      return response.data.access_token;
    } catch (error) {
      logger.error('Failed to get access token from code', {
        error: error.response?.data || error.message
      });
      throw error;
    }
  }
}

module.exports = new FacebookService();