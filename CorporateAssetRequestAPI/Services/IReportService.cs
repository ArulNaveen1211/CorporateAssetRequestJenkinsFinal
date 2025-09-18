public interface IReportService
{
    Task<ReportDataDto> GenerateReportDataAsync(DateTime startDate, DateTime endDate);
    byte[] GenerateExcelReport(ReportDataDto data);
    byte[] GeneratePdfReport(ReportDataDto data);
}
