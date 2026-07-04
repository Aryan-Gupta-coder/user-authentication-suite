import { DataTypes } from 'sequelize';
import sequelize from '../config/db.js';
import User from './User.js';

/**
 * Token Model
 * Stores issued Refresh Tokens for users. Allows for logout invalidation,
 * session revocation, and security audit capability.
 */
const Token = sequelize.define('Token', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
    allowNull: false
  },
  token: {
    type: DataTypes.TEXT,
    allowNull: false,
    unique: true
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id'
    }
  },
  expiresAt: {
    type: DataTypes.DATE,
    allowNull: false
  },
  isRevoked: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    allowNull: false
  }
}, {
  tableName: 'refresh_tokens'
});

// Set up Model Relationships
User.hasMany(Token, { foreignKey: 'userId', as: 'refreshTokens', onDelete: 'CASCADE' });
Token.belongsTo(User, { foreignKey: 'userId', as: 'user' });

export default Token;
