using System.Net;

public class MapEntity
{
    public int Id { get; set; }
    public int Revision { get; private set; }
    public string? GeoJson { get; set; }
    public DateTime TimeStamp { get; set; } = DateTime.Now;
    public bool IsDeleted { get; set; } = false;
    public string DeleteReason { get; set; } = "";
    public string? IPAddress { get; set; }

    //For EntityFramework
    public MapEntity() { }

    //Used when creating a new MapEntity the first time
    public MapEntity(int id, PostMapEntityRequest postMapEntityRequest, IPAddress ipaddress)
    {
        Id = id;
        Revision = 1;
        GeoJson = postMapEntityRequest.GeoJson;
        IPAddress = ipaddress.ToString();
    }

    //Used when creating a new revision of an existing MapEntity
    public MapEntity(MapEntity mapEntity, PostMapEntityRequest postMapEntityRequest, IPAddress ipaddress)
    {
        Id = mapEntity.Id;
        Revision = mapEntity.Revision + 1;
        GeoJson = postMapEntityRequest.GeoJson;
        IPAddress = ipaddress.ToString();
    }

    public void MarkDeleted(string reason, IPAddress ipAddress)
    {
        IsDeleted = true;
        DeleteReason = reason;
        IPAddress = ipAddress.ToString();
    }
}
