using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using StockFlow.Application.Abstractions.Identity;
using StockFlow.Infrastructure.Persistence;

namespace StockFlow.Infrastructure.Identity;

public class RefreshTokenService : IRefreshTokenService
{
    private readonly AppDbContext _dbContext;
    private readonly UserManager<User> _userManager;

    public RefreshTokenService(AppDbContext dbContext, UserManager<User> userManager)
    {
        _dbContext = dbContext;
        _userManager = userManager;
    }

    private static string HashToken(string token)
    {
        var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(token));
        return Convert.ToHexString(bytes).ToLowerInvariant();
    }

    public async Task SaveRefreshTokenAsync(Guid userId, string token, DateTime expiryTime, CancellationToken cancellationToken = default)
    {
        var hashedToken = HashToken(token);
        var user = await _userManager.FindByIdAsync(userId.ToString());
        if (user != null)
        {
            user.RefreshToken = hashedToken;
            user.RefreshTokenExpiryTime = expiryTime;
            await _userManager.UpdateAsync(user);
        }

        _dbContext.UserRefreshTokens.Add(new UserRefreshToken
        {
            UserId = userId,
            Token = hashedToken,
            ExpiryTime = expiryTime,
            IsRevoked = false
        });
        await _dbContext.SaveChangesAsync(cancellationToken);
    }

    public async Task<RefreshTokenValidationResult> ValidateAndRotateRefreshTokenAsync(
        Guid userId,
        string oldToken,
        string newToken,
        DateTime newExpiryTime,
        CancellationToken cancellationToken = default)
    {
        var hashedOldToken = HashToken(oldToken);
        var hashedNewToken = HashToken(newToken);
        var existingToken = await _dbContext.UserRefreshTokens
            .FirstOrDefaultAsync(t => t.UserId == userId && t.Token == hashedOldToken, cancellationToken);

        // Token Reuse Detection
        if (existingToken != null && (existingToken.IsRevoked || existingToken.ReplacedByToken != null))
        {
            var allActiveTokens = await _dbContext.UserRefreshTokens
                .Where(t => t.UserId == userId && !t.IsRevoked)
                .ToListAsync(cancellationToken);

            foreach (var t in allActiveTokens)
            {
                t.IsRevoked = true;
                t.RevokedAt = DateTime.UtcNow;
            }

            var user = await _userManager.FindByIdAsync(userId.ToString());
            if (user != null)
            {
                user.RefreshToken = null;
                user.RefreshTokenExpiryTime = null;
                await _userManager.UpdateSecurityStampAsync(user);
                await _userManager.UpdateAsync(user);
            }

            await _dbContext.SaveChangesAsync(cancellationToken);
            return new RefreshTokenValidationResult(RefreshTokenStatus.ReusedCompromised);
        }

        if (existingToken == null || existingToken.IsRevoked)
        {
            return new RefreshTokenValidationResult(RefreshTokenStatus.Invalid);
        }

        if (existingToken.ExpiryTime <= DateTime.UtcNow)
        {
            return new RefreshTokenValidationResult(RefreshTokenStatus.Expired);
        }

        // Mark old token as revoked and replaced
        existingToken.IsRevoked = true;
        existingToken.RevokedAt = DateTime.UtcNow;
        existingToken.ReplacedByToken = hashedNewToken;

        // Add new token
        _dbContext.UserRefreshTokens.Add(new UserRefreshToken
        {
            UserId = userId,
            Token = hashedNewToken,
            ExpiryTime = newExpiryTime,
            IsRevoked = false
        });

        var targetUser = await _userManager.FindByIdAsync(userId.ToString());
        if (targetUser != null)
        {
            targetUser.RefreshToken = hashedNewToken;
            targetUser.RefreshTokenExpiryTime = newExpiryTime;
            await _userManager.UpdateAsync(targetUser);
        }

        try
        {
            await _dbContext.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            return new RefreshTokenValidationResult(RefreshTokenStatus.ReusedCompromised);
        }
        return new RefreshTokenValidationResult(RefreshTokenStatus.Valid);
    }

    public async Task<Guid?> FindUserIdByRefreshTokenAsync(string token, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(token))
            return null;

        var hashedToken = HashToken(token);
        var tokenEntity = await _dbContext.UserRefreshTokens
            .AsNoTracking()
            .FirstOrDefaultAsync(t => t.Token == hashedToken, cancellationToken);

        return tokenEntity?.UserId;
    }

    public async Task RevokeRefreshTokenAsync(Guid userId, string? token = null, CancellationToken cancellationToken = default)
    {
        var user = await _userManager.FindByIdAsync(userId.ToString());
        if (user != null)
        {
            user.RefreshToken = null;
            user.RefreshTokenExpiryTime = null;
            await _userManager.UpdateAsync(user);
        }

        if (!string.IsNullOrWhiteSpace(token))
        {
            var hashedToken = HashToken(token);
            var tokenEntity = await _dbContext.UserRefreshTokens
                .FirstOrDefaultAsync(t => t.UserId == userId && t.Token == hashedToken, cancellationToken);

            if (tokenEntity != null)
            {
                tokenEntity.IsRevoked = true;
                tokenEntity.RevokedAt = DateTime.UtcNow;
            }
        }
        else
        {
            var activeTokens = await _dbContext.UserRefreshTokens
                .Where(t => t.UserId == userId && !t.IsRevoked)
                .ToListAsync(cancellationToken);

            foreach (var t in activeTokens)
            {
                t.IsRevoked = true;
                t.RevokedAt = DateTime.UtcNow;
            }
        }

        await _dbContext.SaveChangesAsync(cancellationToken);
    }
}
