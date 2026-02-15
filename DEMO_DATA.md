# Demo Data for Incident Bridge

## Scenario A: The Juicy Log
Copy and paste the full block below into the **Raw Technical Input** pane.

```text
2026-02-15T18:21:09.441Z ERROR [payments-service] CorrelationId=9e71f32a-f75f-4f2d-b540-6ad1de22b497
RequestId=8f9021f2f04a4a3e87ea1a51f65b0f44
UserEmail: john.doe@example.com
ClientIP: 192.168.1.55
Authorization: Bearer sk-live-ABCDEF1234567890XYZ987654321
HTTP 500 Internal Server Error at POST /api/v2/invoices/confirm

java.sql.SQLException: ORA-00060: deadlock detected while waiting for resource
	at oracle.jdbc.driver.T4CTTIoer11.processError(T4CTTIoer11.java:509)
	at oracle.jdbc.driver.T4CTTIoer11.processError(T4CTTIoer11.java:461)
	at oracle.jdbc.driver.T4C8Oall.processError(T4C8Oall.java:1104)
	at oracle.jdbc.driver.T4CTTIfun.receive(T4CTTIfun.java:550)
	at oracle.jdbc.driver.T4CTTIfun.doRPC(T4CTTIfun.java:268)
	at oracle.jdbc.driver.T4C8Oall.doOALL(T4C8Oall.java:655)
	at oracle.jdbc.driver.T4CPreparedStatement.doOall8(T4CPreparedStatement.java:270)
	at oracle.jdbc.driver.T4CPreparedStatement.executeForRows(T4CPreparedStatement.java:1052)
	at oracle.jdbc.driver.OracleStatement.doExecuteWithTimeout(OracleStatement.java:1329)
	at oracle.jdbc.driver.OraclePreparedStatement.executeInternal(OraclePreparedStatement.java:3626)
	at oracle.jdbc.driver.OraclePreparedStatement.executeUpdate(OraclePreparedStatement.java:3705)
	at org.springframework.jdbc.core.JdbcTemplate.lambda$update$2(JdbcTemplate.java:991)
	at org.springframework.jdbc.core.JdbcTemplate.execute(JdbcTemplate.java:658)
	at org.springframework.jdbc.core.JdbcTemplate.update(JdbcTemplate.java:988)
	at com.contoso.payments.repository.InvoiceRepository.markAsConfirmed(InvoiceRepository.java:184)
	at com.contoso.payments.service.InvoiceService.confirmInvoice(InvoiceService.java:341)
	at com.contoso.payments.controller.InvoiceController.confirm(InvoiceController.java:112)

Python sidecar trace:
Traceback (most recent call last):
  File "/app/workers/retry_worker.py", line 204, in run
    publish_status(invoice_id, "CONFIRMED")
  File "/app/workers/retry_worker.py", line 119, in publish_status
    raise RuntimeError("Kafka publish timeout after 30000 ms")
RuntimeError: Kafka publish timeout after 30000 ms
```

## Demo Script (Video-Ready)
1. Paste **Scenario A** into the left input pane.
2. Point out the yellow security badge and the redaction toast.
3. Click **Explain it to me first** and show the ELI5 modal.
4. Close the modal and click **Process & Translate**.
5. Show generated communication and switch tone/audience once to demonstrate adaptability.
6. Click **Copy to Clipboard** and highlight success toast + checkmark state.
7. Click **Draft in Outlook** and show prefilled subject/body in the mail draft window.
8. Close by emphasizing that sensitive values were redacted before AI processing.

## Presenter Notes
- Keep pace tight: under 2 minutes for the full flow.
- Emphasize trust: privacy-first sanitization and deterministic fallback behavior.
- Emphasize actionability: ELI5 for internal confidence, then one-click communication actions.
- Emphasize business value: faster incident updates for non-technical stakeholders.
