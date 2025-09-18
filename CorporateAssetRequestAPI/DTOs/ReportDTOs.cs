using System.ComponentModel.DataAnnotations;
public class ExportReportDto
{
    [Required]
    public DateTime StartDate { get; set; }

    [Required]
    public DateTime EndDate { get; set; }

    [Required]
    public string Format { get; set; } = string.Empty; 
}

public class ReportDataDto
{
    public List<RequestSummaryDto> RequestSummaries { get; set; } = new();
    public List<TurnaroundTimeDto> TurnaroundTimes { get; set; } = new();
    public List<DepartmentDemandDto> DepartmentDemand { get; set; } = new();
    public DateTime GeneratedAt { get; set; }
    public DateTime StartDate { get; set; }
    public DateTime EndDate { get; set; }
}

public class RequestSummaryDto
{
    public string Status { get; set; } = string.Empty;
    public int Count { get; set; }
    public double Percentage { get; set; }
}

public class TurnaroundTimeDto
{
    public string Stage { get; set; } = string.Empty;
    public double AverageDays { get; set; }
}

public class DepartmentDemandDto
{
    public string Department { get; set; } = string.Empty;
    public int RequestCount { get; set; }
    public double Percentage { get; set; }
}
