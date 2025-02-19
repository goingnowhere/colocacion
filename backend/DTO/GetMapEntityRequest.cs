public class GetMapEntityRequest
{
    public int Id { get; set; }
    public int Revision { get; set; }
    public string? GeoJson { get; set; }
    public DateTime TimeStamp { get; set; }
    public bool IsDeleted { get; set; }
    public string DeleteReason { get; set; } = "";
}