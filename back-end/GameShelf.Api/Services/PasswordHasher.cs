using System.Security.Cryptography;
using System.Text;

namespace GameShelf.Api.Services;

/// <summary>BCrypt password hashing. Existing PBKDF2 hashes can still be checked during migration.</summary>
public static class PasswordHasher
{
    private const int SaltBytes = 16;
    private const int HashBytes = 32;

    public static string Hash(string password) => BCrypt.Net.BCrypt.HashPassword(password);

    public static bool Verify(string password, string stored)
    {
        if (stored.StartsWith("$2", StringComparison.Ordinal))
        {
            if (Encoding.UTF8.GetByteCount(password) > 72 || password.Contains('\0')) return false;
            try { return BCrypt.Net.BCrypt.Verify(password, stored); }
            catch (BCrypt.Net.SaltParseException) { return false; }
            catch (ArgumentException) { return false; }
        }

        // Legacy PBKDF2 format: iterations.saltBase64.hashBase64.
        var parts = stored.Split('.');
        if (parts.Length != 3 || !int.TryParse(parts[0], out var iterations) || iterations < 1 || iterations > 2_000_000)
            return false;
        try
        {
            var salt = Convert.FromBase64String(parts[1]);
            var expected = Convert.FromBase64String(parts[2]);
            if (salt.Length < SaltBytes || expected.Length != HashBytes) return false;
            var actual = Rfc2898DeriveBytes.Pbkdf2(
                Encoding.UTF8.GetBytes(password), salt, iterations, HashAlgorithmName.SHA256, HashBytes);
            return CryptographicOperations.FixedTimeEquals(actual, expected);
        }
        catch (FormatException)
        {
            return false;
        }
    }

    // Upgrade older hashes after a successful login without changing the password.
    public static bool NeedsRehash(string stored)
        => !stored.StartsWith("$2", StringComparison.Ordinal);
}
