public class PostMapEntityRequest
{
    public int Id { get; set; } //This is needed when updating a map entity
    public string GeoJson { get; set; } = string.Empty;
}