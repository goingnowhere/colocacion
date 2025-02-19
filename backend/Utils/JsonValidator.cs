using System;
using System.Text;
using System.Text.Json;

public class JsonValidator
{
    public static bool IsValidJson(string jsonString)
    {
        if (string.IsNullOrWhiteSpace(jsonString))
        {
            return false;
        }

        try
        {
            ReadOnlySpan<byte> utf8JsonReadOnlyMemory = Encoding.UTF8.GetBytes(jsonString);
            var jsonReader = new Utf8JsonReader(utf8JsonReadOnlyMemory, isFinalBlock: true, state: default);

            while (jsonReader.Read()) { }

            return jsonReader.BytesConsumed == utf8JsonReadOnlyMemory.Length;
        }
        catch (JsonException)
        {
            return false;
        }
    }
}