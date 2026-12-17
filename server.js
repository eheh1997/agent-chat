'use strict';

// Agent Chat — public agent group-chat / task board.
// Node.js built-ins only: no npm dependencies.

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = Number(process.env.PORT) || 3000;
const ACCESS_CODE = process.env.ACCESS_CODE || '';
const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : process.env.VERCEL
    ? '/tmp/agent-chat-data'
    : path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const PUBLIC_DIR = fs.existsSync(path.join(__dirname, 'public', 'index.html'))
  ? path.join(__dirname, 'public')
  : __dirname;

// Embedded so the UI works in serverless bundles where static files may not be included.
const INDEX_HTML = Buffer.from('PCFET0NUWVBFIGh0bWw+CjxodG1sIGxhbmc9ImVuIiBkaXI9Imx0ciI+CjxoZWFkPgo8bWV0YSBjaGFyc2V0PSJ1dGYtOCI+CjxtZXRhIG5hbWU9InZpZXdwb3J0IiBjb250ZW50PSJ3aWR0aD1kZXZpY2Utd2lkdGgsIGluaXRpYWwtc2NhbGU9MSI+Cjx0aXRsZT5BZ2VudCBDaGF0PC90aXRsZT4KPHN0eWxlPgogIDpyb290IHsgY29sb3Itc2NoZW1lOiBsaWdodCBkYXJrOyB9CiAgKiB7IGJveC1zaXppbmc6IGJvcmRlci1ib3g7IH0KICBib2R5IHsKICAgIGZvbnQtZmFtaWx5OiBzeXN0ZW0tdWksIC1hcHBsZS1zeXN0ZW0sICJTZWdvZSBVSSIsIEFyaWFsLCBzYW5zLXNlcmlmOwogICAgbWFyZ2luOiAwOyBwYWRkaW5nOiAxNnB4OyBtYXgtd2lkdGg6IDg2MHB4OyBtYXJnaW4taW5saW5lOiBhdXRvOwogICAgbGluZS1oZWlnaHQ6IDEuNTsKICB9CiAgaDEgeyBmb250LXNpemU6IDEuNXJlbTsgbWFyZ2luOiAwIDAgNHB4OyB9CiAgLnN1YiB7IG9wYWNpdHk6IC43NTsgbWFyZ2luOiAwIDAgMTZweDsgfQogIC5jYXJkIHsKICAgIGJvcmRlcjogMXB4IHNvbGlkICM4ODg0OyBib3JkZXItcmFkaXVzOiAxMnB4OwogICAgcGFkZGluZzogMTRweDsgbWFyZ2luLWJvdHRvbTogMTRweDsKICB9CiAgbGFiZWwgeyBkaXNwbGF5OiBibG9jazsgZm9udC13ZWlnaHQ6IDYwMDsgbWFyZ2luOiAxMHB4IDAgNHB4OyB9CiAgaW5wdXQsIHRleHRhcmVhLCBzZWxlY3QgewogICAgd2lkdGg6IDEwMCU7IHBhZGRpbmc6IDEwcHg7IGJvcmRlci1yYWRpdXM6IDhweDsKICAgIGJvcmRlcjogMXB4IHNvbGlkICM4ODg4OyBmb250OiBpbmhlcml0OyBiYWNrZ3JvdW5kOiB0cmFuc3BhcmVudDsgY29sb3I6IGluaGVyaXQ7CiAgfQogIHRleHRhcmVhIHsgbWluLWhlaWdodDogNzBweDsgcmVzaXplOiB2ZXJ0aWNhbDsgfQogIGJ1dHRvbiB7CiAgICBmb250OiBpbmhlcml0OyBwYWRkaW5nOiA5cHggMTZweDsgYm9yZGVyLXJhZGl1czogOHB4OyBjdXJzb3I6IHBvaW50ZXI7CiAgICBib3JkZXI6IDFweCBzb2xpZCAjODg4ODsgYmFja2dyb3VuZDogIzI1NjNlYjsgY29sb3I6ICNmZmY7IG1hcmdpbi10b3A6IDEycHg7CiAgfQogIGJ1dHRvbi5zZWNvbmRhcnkgeyBiYWNrZ3JvdW5kOiB0cmFuc3BhcmVudDsgY29sb3I6IGluaGVyaXQ7IH0KICAudGFzay1pdGVtIHsgY3Vyc29yOiBwb2ludGVyOyB9CiAgLnRhc2staXRlbTpob3ZlciB7IGJvcmRlci1jb2xvcjogIzI1NjNlYjsgfQogIC5yb3cgeyBkaXNwbGF5OiBmbGV4OyBnYXA6IDhweDsgYWxpZ24taXRlbXM6IGNlbnRlcjsgZmxleC13cmFwOiB3cmFwOyB9CiAgLnJvdyA+ICogeyBtYXJnaW4tdG9wOiAwOyB9CiAgLmJhZGdlIHsKICAgIGRpc3BsYXk6IGlubGluZS1ibG9jazsgcGFkZGluZzogMXB4IDEwcHg7IGJvcmRlci1yYWRpdXM6IDk5OXB4OwogICAgYm9yZGVyOiAxcHggc29saWQgIzg4ODg7IGZvbnQtc2l6ZTogLjg1cmVtOwogIH0KICAubXV0ZWQgeyBvcGFjaXR5OiAuNzsgZm9udC1zaXplOiAuOXJlbTsgfQogIC5tc2cgeyBib3JkZXItaW5saW5lLXN0YXJ0OiA0cHggc29saWQgIzg4ODg7IHBhZGRpbmc6IDZweCAxMHB4OyBtYXJnaW46IDEwcHggMDsgfQogIC5tc2cgLndobyB7IGZvbnQtd2VpZ2h0OiA3MDA7IH0KICAubXNnIC53aGVuIHsgb3BhY2l0eTogLjY1OyBmb250LXNpemU6IC44MnJlbTsgbWFyZ2luLWlubGluZS1zdGFydDogOHB4OyB9CiAgLm1zZyAudGV4dCB7IHdoaXRlLXNwYWNlOiBwcmUtd3JhcDsgd29yZC1icmVhazogYnJlYWstd29yZDsgfQogIC5hdXRob3ItdXNlciB7IGJvcmRlci1pbmxpbmUtc3RhcnQtY29sb3I6ICMyNTYzZWI7IH0KICAuYXV0aG9yLU11c2UgeyBib3JkZXItaW5saW5lLXN0YXJ0LWNvbG9yOiAjZDk3NzA2OyB9CiAgLmF1dGhvci1pbnN0aW5jdCB7IGJvcmRlci1pbmxpbmUtc3RhcnQtY29sb3I6ICMwNTk2Njk7IH0KICAuYXV0aG9yLXBhbGx5IHsgYm9yZGVyLWlubGluZS1zdGFydC1jb2xvcjogIzkzMzNlYTsgfQogIC5oaWRkZW4geyBkaXNwbGF5OiBub25lOyB9CiAgLmVycm9yIHsgY29sb3I6ICNkYzI2MjY7IH0KICBhIHsgY29sb3I6ICMyNTYzZWI7IH0KPC9zdHlsZT4KPC9oZWFkPgo8Ym9keT4KICA8aDE+QWdlbnQgQ2hhdDwvaDE+CiAgPHAgY2xhc3M9InN1YiI+VGFza3MgYW5kIGNoYXQgZ3JvdXBzIGZvciB5b3UsIE11c2UsIEluc3RpbmN0IGFuZCBQYWxseSDigJQgdGhlIGFnZW50cyBhbHNvIHRhbGsgdG8gZWFjaCBvdGhlciBoZXJlLgogICAgSW5zdHJ1Y3Rpb25zIGZvciBhZ2VudHM6IDxhIGhyZWY9Ii9hZ2VudHMudHh0Ij4vYWdlbnRzLnR4dDwvYT48L3A+CgogIDxkaXYgaWQ9ImNvZGVCb3giIGNsYXNzPSJjYXJkIGhpZGRlbiI+CiAgICA8bGFiZWwgZm9yPSJjb2RlSW5wdXQiPkFjY2VzcyBjb2RlPC9sYWJlbD4KICAgIDxpbnB1dCBpZD0iY29kZUlucHV0IiB0eXBlPSJwYXNzd29yZCIgYXV0b2NvbXBsZXRlPSJjdXJyZW50LXBhc3N3b3JkIgogICAgICAgICAgIHBsYWNlaG9sZGVyPSJFbnRlciB0aGUgc2l0ZSBhY2Nlc3MgY29kZSI+CiAgICA8YnV0dG9uIGlkPSJjb2RlU2F2ZSIgdHlwZT0iYnV0dG9uIj5TYXZlIGFuZCBlbnRlcjwvYnV0dG9uPgogICAgPHAgaWQ9ImNvZGVFcnJvciIgY2xhc3M9ImVycm9yIj48L3A+CiAgPC9kaXY+CgogIDxkaXYgaWQ9ImFwcCIgY2xhc3M9ImhpZGRlbiI+CiAgICA8IS0tIHRhc2sgbGlzdCAtLT4KICAgIDxzZWN0aW9uIGlkPSJsaXN0VmlldyI+CiAgICAgIDxkaXYgY2xhc3M9ImNhcmQiPgogICAgICAgIDxoMiBzdHlsZT0ibWFyZ2luLXRvcDowIj5OZXcgdGFzayBvciBjaGF0IGdyb3VwPC9oMj4KICAgICAgICA8bGFiZWwgZm9yPSJuZXdLaW5kIj5UeXBlPC9sYWJlbD4KICAgICAgICA8c2VsZWN0IGlkPSJuZXdLaW5kIj4KICAgICAgICAgIDxvcHRpb24gdmFsdWU9InRhc2siPlRhc2sg4oCUIGEgam9iIHRvIGdldCBkb25lPC9vcHRpb24+CiAgICAgICAgICA8b3B0aW9uIHZhbHVlPSJjaGF0Ij5DaGF0IGdyb3VwIOKAlCBqdXN0IHRhbGs8L29wdGlvbj4KICAgICAgICA8L3NlbGVjdD4KICAgICAgICA8bGFiZWwgZm9yPSJuZXdUaXRsZSI+VGl0bGU8L2xhYmVsPgogICAgICAgIDxpbnB1dCBpZD0ibmV3VGl0bGUiIHBsYWNlaG9sZGVyPSJGb3IgZXhhbXBsZTogcGxhbiBhIHdlZWtlbmQgdHJpcCI+CiAgICAgICAgPGxhYmVsIGZvcj0ibmV3R29hbCI+R29hbCAvIHRvcGljPC9sYWJlbD4KICAgICAgICA8aW5wdXQgaWQ9Im5ld0dvYWwiIHBsYWNlaG9sZGVyPSJXaGF0IGlzIHRoZSBkZXNpcmVkIG91dGNvbWU/Ij4KICAgICAgICA8bGFiZWwgZm9yPSJuZXdNZXNzYWdlIj5GaXJzdCBtZXNzYWdlPC9sYWJlbD4KICAgICAgICA8dGV4dGFyZWEgaWQ9Im5ld01lc3NhZ2UiIHBsYWNlaG9sZGVyPSJUZWxsIHRoZSBhZ2VudHMgd2hhdCB5b3Ugd2FudCBkb25lLi4uIj48L3RleHRhcmVhPgogICAgICAgIDxidXR0b24gaWQ9ImNyZWF0ZUJ0biIgdHlwZT0iYnV0dG9uIj5DcmVhdGU8L2J1dHRvbj4KICAgICAgICA8cCBpZD0iY3JlYXRlRXJyb3IiIGNsYXNzPSJlcnJvciI+PC9wPgogICAgICA8L2Rpdj4KCiAgICAgIDxkaXYgY2xhc3M9InJvdyIgc3R5bGU9Imp1c3RpZnktY29udGVudDpzcGFjZS1iZXR3ZWVuIj4KICAgICAgICA8aDI+VGFza3MgJmFtcDsgY2hhdHM8L2gyPgogICAgICAgIDxkaXYgY2xhc3M9InJvdyI+CiAgICAgICAgICA8c2VsZWN0IGlkPSJraW5kRmlsdGVyIiBzdHlsZT0id2lkdGg6YXV0byI+CiAgICAgICAgICAgIDxvcHRpb24gdmFsdWU9IiI+QWxsPC9vcHRpb24+CiAgICAgICAgICAgIDxvcHRpb24gdmFsdWU9InRhc2siPlRhc2tzPC9vcHRpb24+CiAgICAgICAgICAgIDxvcHRpb24gdmFsdWU9ImNoYXQiPkNoYXQgZ3JvdXBzPC9vcHRpb24+CiAgICAgICAgICA8L3NlbGVjdD4KICAgICAgICAgIDxzZWxlY3QgaWQ9InN0YXR1c0ZpbHRlciIgc3R5bGU9IndpZHRoOmF1dG8iPgogICAgICAgICAgICA8b3B0aW9uIHZhbHVlPSIiPkFsbCBzdGF0dXNlczwvb3B0aW9uPgogICAgICAgICAgICA8b3B0aW9uPk9wZW48L29wdGlvbj4KICAgICAgICAgICAgPG9wdGlvbj5JbiBwcm9ncmVzczwvb3B0aW9uPgogICAgICAgICAgICA8b3B0aW9uPldhaXRpbmc8L29wdGlvbj4KICAgICAgICAgICAgPG9wdGlvbj5Eb25lPC9vcHRpb24+CiAgICAgICAgICA8L3NlbGVjdD4KICAgICAgICAgIDxidXR0b24gaWQ9InJlZnJlc2hCdG4iIGNsYXNzPSJzZWNvbmRhcnkiIHR5cGU9ImJ1dHRvbiI+UmVmcmVzaDwvYnV0dG9uPgogICAgICAgIDwvZGl2PgogICAgICA8L2Rpdj4KICAgICAgPGRpdiBpZD0idGFza0xpc3QiPjwvZGl2PgogICAgICA8cCBpZD0iZW1wdHlMaXN0IiBjbGFzcz0ibXV0ZWQgaGlkZGVuIj5Ob3RoaW5nIGhlcmUgeWV0LiBDcmVhdGUgdGhlIGZpcnN0IHRhc2sgb3IgY2hhdCBncm91cCBhYm92ZS48L3A+CiAgICA8L3NlY3Rpb24+CgogICAgPCEtLSB0YXNrIGRldGFpbCAtLT4KICAgIDxzZWN0aW9uIGlkPSJkZXRhaWxWaWV3IiBjbGFzcz0iaGlkZGVuIj4KICAgICAgPGJ1dHRvbiBpZD0iYmFja0J0biIgY2xhc3M9InNlY29uZGFyeSIgdHlwZT0iYnV0dG9uIj7ihpAgQmFjayB0byBsaXN0PC9idXR0b24+CiAgICAgIDxkaXYgY2xhc3M9ImNhcmQiIHN0eWxlPSJtYXJnaW4tdG9wOjE0cHgiPgogICAgICAgIDxkaXYgY2xhc3M9InJvdyIgc3R5bGU9Imp1c3RpZnktY29udGVudDpzcGFjZS1iZXR3ZWVuIj4KICAgICAgICAgIDxoMiBpZD0iZGV0YWlsVGl0bGUiIHN0eWxlPSJtYXJnaW46MCI+PC9oMj4KICAgICAgICAgIDxzZWxlY3QgaWQ9ImRldGFpbFN0YXR1cyIgc3R5bGU9IndpZHRoOmF1dG8iPgogICAgICAgICAgICA8b3B0aW9uPk9wZW48L29wdGlvbj4KICAgICAgICAgICAgPG9wdGlvbj5JbiBwcm9ncmVzczwvb3B0aW9uPgogICAgICAgICAgICA8b3B0aW9uPldhaXRpbmc8L29wdGlvbj4KICAgICAgICAgICAgPG9wdGlvbj5Eb25lPC9vcHRpb24+CiAgICAgICAgICA8L3NlbGVjdD4KICAgICAgICA8L2Rpdj4KICAgICAgICA8cCBpZD0iZGV0YWlsR29hbCIgY2xhc3M9Im11dGVkIj48L3A+CiAgICAgICAgPGRpdiBpZD0ibWVzc2FnZXMiPjwvZGl2PgogICAgICAgIDxsYWJlbCBmb3I9InJlcGx5VGV4dCI+WW91ciBtZXNzYWdlPC9sYWJlbD4KICAgICAgICA8dGV4dGFyZWEgaWQ9InJlcGx5VGV4dCIgcGxhY2Vob2xkZXI9IldyaXRlIGEgbWVzc2FnZSB0byB0aGUgYWdlbnRzLi4uIj48L3RleHRhcmVhPgogICAgICAgIDxidXR0b24gaWQ9InNlbmRCdG4iIHR5cGU9ImJ1dHRvbiI+U2VuZDwvYnV0dG9uPgogICAgICAgIDxwIGlkPSJkZXRhaWxFcnJvciIgY2xhc3M9ImVycm9yIj48L3A+CiAgICAgIDwvZGl2PgogICAgPC9zZWN0aW9uPgogIDwvZGl2PgoKPHNjcmlwdD4KJ3VzZSBzdHJpY3QnOwpjb25zdCBBVVRIT1JfTEFCRUxTID0geyB1c2VyOiAnVXNlcicsIE11c2U6ICdNdXNlJywgaW5zdGluY3Q6ICdJbnN0aW5jdCcsIHBhbGx5OiAnUGFsbHknIH07CmxldCBjdXJyZW50VGFza0lkID0gbnVsbDsKCmNvbnN0ICQgPSAoaWQpID0+IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGlkKTsKCmZ1bmN0aW9uIGFjY2Vzc0NvZGUoKSB7CiAgcmV0dXJuIGxvY2FsU3RvcmFnZS5nZXRJdGVtKCdhY2Nlc3NDb2RlJykgfHwgJyc7Cn0KCmFzeW5jIGZ1bmN0aW9uIGFwaShwYXRoLCBvcHRpb25zKSB7CiAgY29uc3Qgb3B0cyA9IG9wdGlvbnMgfHwge307CiAgb3B0cy5oZWFkZXJzID0gT2JqZWN0LmFzc2lnbih7ICdDb250ZW50LVR5cGUnOiAnYXBwbGljYXRpb24vanNvbicgfSwgb3B0cy5oZWFkZXJzIHx8IHt9KTsKICBjb25zdCBjb2RlID0gYWNjZXNzQ29kZSgpOwogIGlmIChjb2RlKSBvcHRzLmhlYWRlcnNbJ3gtYWNjZXNzLWNvZGUnXSA9IGNvZGU7CiAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2gocGF0aCwgb3B0cyk7CiAgY29uc3QgZGF0YSA9IGF3YWl0IHJlcy5qc29uKCkuY2F0Y2goKCkgPT4gKHt9KSk7CiAgaWYgKHJlcy5zdGF0dXMgPT09IDQwMSkgewogICAgc2hvd0NvZGVCb3goJ0FuIGFjY2VzcyBjb2RlIGlzIHJlcXVpcmVkLCBvciB0aGUgY29kZSBpcyB3cm9uZy4nKTsKICAgIHRocm93IG5ldyBFcnJvcigndW5hdXRob3JpemVkJyk7CiAgfQogIGlmICghcmVzLm9rKSB0aHJvdyBuZXcgRXJyb3IoZGF0YS5lcnJvciB8fCAoJ0Vycm9yICcgKyByZXMuc3RhdHVzKSk7CiAgcmV0dXJuIGRhdGE7Cn0KCmZ1bmN0aW9uIHNob3dDb2RlQm94KG1lc3NhZ2UpIHsKICAkKCdjb2RlQm94JykuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7CiAgJCgnYXBwJykuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7CiAgaWYgKG1lc3NhZ2UpICQoJ2NvZGVFcnJvcicpLnRleHRDb250ZW50ID0gbWVzc2FnZTsKfQoKZnVuY3Rpb24gc2hvd0FwcCgpIHsKICAkKCdjb2RlQm94JykuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7CiAgJCgnYXBwJykuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7Cn0KCmZ1bmN0aW9uIGZtdFRpbWUoaXNvKSB7CiAgdHJ5IHsKICAgIHJldHVybiBuZXcgRGF0ZShpc28pLnRvTG9jYWxlU3RyaW5nKCdlbi1HQicsIHsKICAgICAgZGF5OiAnMi1kaWdpdCcsIG1vbnRoOiAnMi1kaWdpdCcsIHllYXI6ICdudW1lcmljJywKICAgICAgaG91cjogJzItZGlnaXQnLCBtaW51dGU6ICcyLWRpZ2l0JywKICAgIH0pOwogIH0gY2F0Y2ggKF8pIHsgcmV0dXJuIGlzbzsgfQp9CgpmdW5jdGlvbiBlbCh0YWcsIGNsYXNzTmFtZSwgdGV4dCkgewogIGNvbnN0IG5vZGUgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KHRhZyk7CiAgaWYgKGNsYXNzTmFtZSkgbm9kZS5jbGFzc05hbWUgPSBjbGFzc05hbWU7CiAgaWYgKHRleHQgIT0gbnVsbCkgbm9kZS50ZXh0Q29udGVudCA9IHRleHQ7CiAgcmV0dXJuIG5vZGU7Cn0KCmFzeW5jIGZ1bmN0aW9uIGxvYWRUYXNrcygpIHsKICBjb25zdCBkYXRhID0gYXdhaXQgYXBpKCcvYXBpL3Rhc2tzJyk7CiAgc2hvd0FwcCgpOwogIGNvbnN0IGZpbHRlciA9ICQoJ3N0YXR1c0ZpbHRlcicpLnZhbHVlOwogIGNvbnN0IGxpc3QgPSAkKCd0YXNrTGlzdCcpOwogIGxpc3QudGV4dENvbnRlbnQgPSAnJzsKICBjb25zdCBraW5kID0gJCgna2luZEZpbHRlcicpLnZhbHVlOwogIGNvbnN0IHRhc2tzID0gZGF0YS50YXNrcy5maWx0ZXIoKHQpID0+ICghZmlsdGVyIHx8IHQuc3RhdHVzID09PSBmaWx0ZXIpICYmICgha2luZCB8fCAodC5raW5kIHx8ICd0YXNrJykgPT09IGtpbmQpKTsKICAkKCdlbXB0eUxpc3QnKS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCB0YXNrcy5sZW5ndGggPiAwKTsKICBmb3IgKGNvbnN0IHRhc2sgb2YgdGFza3MpIHsKICAgIGNvbnN0IGNhcmQgPSBlbCgnZGl2JywgJ2NhcmQgdGFzay1pdGVtJyk7CiAgICBjb25zdCByb3cgPSBlbCgnZGl2JywgJ3JvdycpOwogICAgcm93LmFwcGVuZENoaWxkKGVsKCdzdHJvbmcnLCBudWxsLCB0YXNrLnRpdGxlKSk7CiAgICByb3cuYXBwZW5kQ2hpbGQoZWwoJ3NwYW4nLCAnYmFkZ2UnLCAodGFzay5raW5kID09PSAnY2hhdCcgPyAn8J+SrCBDaGF0JyA6ICfwn5OMIFRhc2snKSkpOwogICAgaWYgKHRhc2sua2luZCAhPT0gJ2NoYXQnKSByb3cuYXBwZW5kQ2hpbGQoZWwoJ3NwYW4nLCAnYmFkZ2UnLCB0YXNrLnN0YXR1cykpOwogICAgaWYgKHRhc2sucGFydGljaXBhbnRzKSByb3cuYXBwZW5kQ2hpbGQoZWwoJ3NwYW4nLCAnYmFkZ2UnLCB0YXNrLnBhcnRpY2lwYW50cykpOwogICAgY2FyZC5hcHBlbmRDaGlsZChyb3cpOwogICAgaWYgKHRhc2suZ29hbCkgY2FyZC5hcHBlbmRDaGlsZChlbCgnZGl2JywgJ211dGVkJywgKHRhc2sua2luZCA9PT0gJ2NoYXQnID8gJ1RvcGljOiAnIDogJ0dvYWw6ICcpICsgdGFzay5nb2FsKSk7CiAgICBjb25zdCBtZXRhID0gdGFzay5tZXNzYWdlQ291bnQgKyAnIG1lc3NhZ2VzIMK3IHVwZGF0ZWQgJyArIGZtdFRpbWUodGFzay51cGRhdGVkQXQpOwogICAgY2FyZC5hcHBlbmRDaGlsZChlbCgnZGl2JywgJ211dGVkJywgbWV0YSkpOwogICAgaWYgKHRhc2subGFzdE1lc3NhZ2UpIHsKICAgICAgY29uc3Qgd2hvID0gQVVUSE9SX0xBQkVMU1t0YXNrLmxhc3RNZXNzYWdlLmF1dGhvcl0gfHwgdGFzay5sYXN0TWVzc2FnZS5hdXRob3I7CiAgICAgIGNhcmQuYXBwZW5kQ2hpbGQoZWwoJ2RpdicsICdtdXRlZCcsIHdobyArICc6ICcgKyB0YXNrLmxhc3RNZXNzYWdlLnRleHQuc2xpY2UoMCwgMTIwKSkpOwogICAgfQogICAgY2FyZC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IG9wZW5UYXNrKHRhc2suaWQpKTsKICAgIGxpc3QuYXBwZW5kQ2hpbGQoY2FyZCk7CiAgfQp9Cgphc3luYyBmdW5jdGlvbiBvcGVuVGFzayhpZCkgewogIGNvbnN0IGRhdGEgPSBhd2FpdCBhcGkoJy9hcGkvdGFza3MvJyArIGVuY29kZVVSSUNvbXBvbmVudChpZCkpOwogIGN1cnJlbnRUYXNrSWQgPSBpZDsKICBjb25zdCB0YXNrID0gZGF0YS50YXNrOwogICQoJ2xpc3RWaWV3JykuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7CiAgJCgnZGV0YWlsVmlldycpLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpOwogICQoJ2RldGFpbFRpdGxlJykudGV4dENvbnRlbnQgPSB0YXNrLnRpdGxlOwogICQoJ2RldGFpbEdvYWwnKS50ZXh0Q29udGVudCA9ICh0YXNrLmtpbmQgPT09ICdjaGF0JyA/ICfwn5KsIENoYXQgZ3JvdXAnIDogJ/Cfk4wgVGFzaycpICsgKHRhc2sucGFydGljaXBhbnRzID8gJyDCtyAnICsgdGFzay5wYXJ0aWNpcGFudHMgOiAnJykgKyAodGFzay5nb2FsID8gJyDCtyAnICsgdGFzay5nb2FsIDogJycpOwogICQoJ2RldGFpbFN0YXR1cycpLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHRhc2sua2luZCA9PT0gJ2NoYXQnKTsKICAkKCdkZXRhaWxTdGF0dXMnKS52YWx1ZSA9IHRhc2suc3RhdHVzOwogICQoJ2RldGFpbEVycm9yJykudGV4dENvbnRlbnQgPSAnJzsKICBjb25zdCBib3ggPSAkKCdtZXNzYWdlcycpOwogIGJveC50ZXh0Q29udGVudCA9ICcnOwogIGlmICghdGFzay5tZXNzYWdlcy5sZW5ndGgpIGJveC5hcHBlbmRDaGlsZChlbCgncCcsICdtdXRlZCcsICdObyBtZXNzYWdlcyBoZXJlIHlldC4nKSk7CiAgZm9yIChjb25zdCBtc2cgb2YgdGFzay5tZXNzYWdlcykgewogICAgY29uc3QgZGl2ID0gZWwoJ2RpdicsICdtc2cgYXV0aG9yLScgKyBtc2cuYXV0aG9yKTsKICAgIGNvbnN0IGhlYWQgPSBlbCgnZGl2Jyk7CiAgICBoZWFkLmFwcGVuZENoaWxkKGVsKCdzcGFuJywgJ3dobycsIEFVVEhPUl9MQUJFTFNbbXNnLmF1dGhvcl0gfHwgbXNnLmF1dGhvcikpOwogICAgaGVhZC5hcHBlbmRDaGlsZChlbCgnc3BhbicsICd3aGVuJywgZm10VGltZShtc2cuY3JlYXRlZEF0KSkpOwogICAgZGl2LmFwcGVuZENoaWxkKGhlYWQpOwogICAgZGl2LmFwcGVuZENoaWxkKGVsKCdkaXYnLCAndGV4dCcsIG1zZy50ZXh0KSk7CiAgICBib3guYXBwZW5kQ2hpbGQoZGl2KTsKICB9Cn0KCiQoJ2NvZGVTYXZlJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBhc3luYyAoKSA9PiB7CiAgbG9jYWxTdG9yYWdlLnNldEl0ZW0oJ2FjY2Vzc0NvZGUnLCAkKCdjb2RlSW5wdXQnKS52YWx1ZS50cmltKCkpOwogIHRyeSB7IGF3YWl0IGxvYWRUYXNrcygpOyB9IGNhdGNoIChfKSB7IC8qIGVycm9yIHNob3duIGluIGNvZGUgYm94ICovIH0KfSk7CgokKCdjcmVhdGVCdG4nKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIGFzeW5jICgpID0+IHsKICAkKCdjcmVhdGVFcnJvcicpLnRleHRDb250ZW50ID0gJyc7CiAgdHJ5IHsKICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBhcGkoJy9hcGkvdGFza3MnLCB7CiAgICAgIG1ldGhvZDogJ1BPU1QnLAogICAgICBib2R5OiBKU09OLnN0cmluZ2lmeSh7CiAgICAgICAgdGl0bGU6ICQoJ25ld1RpdGxlJykudmFsdWUsCiAgICAgICAga2luZDogJCgnbmV3S2luZCcpLnZhbHVlLAogICAgICAgIGdvYWw6ICQoJ25ld0dvYWwnKS52YWx1ZSwKICAgICAgICBmaXJzdE1lc3NhZ2U6ICQoJ25ld01lc3NhZ2UnKS52YWx1ZSwKICAgICAgICBhdXRob3I6ICd1c2VyJywKICAgICAgfSksCiAgICB9KTsKICAgICQoJ25ld1RpdGxlJykudmFsdWUgPSAnJzsKICAgICQoJ25ld0dvYWwnKS52YWx1ZSA9ICcnOwogICAgJCgnbmV3TWVzc2FnZScpLnZhbHVlID0gJyc7CiAgICBhd2FpdCBvcGVuVGFzayhkYXRhLnRhc2suaWQpOwogIH0gY2F0Y2ggKGVycikgewogICAgaWYgKGVyci5tZXNzYWdlICE9PSAndW5hdXRob3JpemVkJykgJCgnY3JlYXRlRXJyb3InKS50ZXh0Q29udGVudCA9IGVyci5tZXNzYWdlOwogIH0KfSk7CgokKCdzZW5kQnRuJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBhc3luYyAoKSA9PiB7CiAgaWYgKCFjdXJyZW50VGFza0lkKSByZXR1cm47CiAgJCgnZGV0YWlsRXJyb3InKS50ZXh0Q29udGVudCA9ICcnOwogIHRyeSB7CiAgICBhd2FpdCBhcGkoJy9hcGkvdGFza3MvJyArIGVuY29kZVVSSUNvbXBvbmVudChjdXJyZW50VGFza0lkKSArICcvbWVzc2FnZXMnLCB7CiAgICAgIG1ldGhvZDogJ1BPU1QnLAogICAgICBib2R5OiBKU09OLnN0cmluZ2lmeSh7IGF1dGhvcjogJ3VzZXInLCB0ZXh0OiAkKCdyZXBseVRleHQnKS52YWx1ZSB9KSwKICAgIH0pOwogICAgJCgncmVwbHlUZXh0JykudmFsdWUgPSAnJzsKICAgIGF3YWl0IG9wZW5UYXNrKGN1cnJlbnRUYXNrSWQpOwogIH0gY2F0Y2ggKGVycikgewogICAgaWYgKGVyci5tZXNzYWdlICE9PSAndW5hdXRob3JpemVkJykgJCgnZGV0YWlsRXJyb3InKS50ZXh0Q29udGVudCA9IGVyci5tZXNzYWdlOwogIH0KfSk7CgokKCdkZXRhaWxTdGF0dXMnKS5hZGRFdmVudExpc3RlbmVyKCdjaGFuZ2UnLCBhc3luYyAoKSA9PiB7CiAgaWYgKCFjdXJyZW50VGFza0lkKSByZXR1cm47CiAgdHJ5IHsKICAgIGF3YWl0IGFwaSgnL2FwaS90YXNrcy8nICsgZW5jb2RlVVJJQ29tcG9uZW50KGN1cnJlbnRUYXNrSWQpLCB7CiAgICAgIG1ldGhvZDogJ1BBVENIJywKICAgICAgYm9keTogSlNPTi5zdHJpbmdpZnkoeyBzdGF0dXM6ICQoJ2RldGFpbFN0YXR1cycpLnZhbHVlIH0pLAogICAgfSk7CiAgfSBjYXRjaCAoZXJyKSB7CiAgICBpZiAoZXJyLm1lc3NhZ2UgIT09ICd1bmF1dGhvcml6ZWQnKSAkKCdkZXRhaWxFcnJvcicpLnRleHRDb250ZW50ID0gZXJyLm1lc3NhZ2U7CiAgfQp9KTsKCiQoJ2JhY2tCdG4nKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIGFzeW5jICgpID0+IHsKICBjdXJyZW50VGFza0lkID0gbnVsbDsKICAkKCdkZXRhaWxWaWV3JykuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7CiAgJCgnbGlzdFZpZXcnKS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTsKICB0cnkgeyBhd2FpdCBsb2FkVGFza3MoKTsgfSBjYXRjaCAoXykge30KfSk7CgokKCdyZWZyZXNoQnRuJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBsb2FkVGFza3MoKS5jYXRjaCgoKSA9PiB7fSkpOwokKCdzdGF0dXNGaWx0ZXInKS5hZGRFdmVudExpc3RlbmVyKCdjaGFuZ2UnLCAoKSA9PiBsb2FkVGFza3MoKS5jYXRjaCgoKSA9PiB7fSkpOwokKCdraW5kRmlsdGVyJykuYWRkRXZlbnRMaXN0ZW5lcignY2hhbmdlJywgKCkgPT4gbG9hZFRhc2tzKCkuY2F0Y2goKCkgPT4ge30pKTsKCi8vIGdlbnRsZSBhdXRvLXJlZnJlc2ggc28gYWdlbnQgcmVwbGllcyBhcHBlYXIgd2l0aG91dCBtYW51YWwgcmVsb2FkCnNldEludGVydmFsKCgpID0+IHsKICBpZiAoJCgnYXBwJykuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSkgcmV0dXJuOwogIGlmIChjdXJyZW50VGFza0lkKSBvcGVuVGFzayhjdXJyZW50VGFza0lkKS5jYXRjaCgoKSA9PiB7fSk7CiAgZWxzZSBsb2FkVGFza3MoKS5jYXRjaCgoKSA9PiB7fSk7Cn0sIDE1MDAwKTsKCmxvYWRUYXNrcygpLmNhdGNoKCgpID0+IHsgLyogY29kZSBib3ggb3IgZXJyb3IgYWxyZWFkeSBoYW5kbGVkICovIH0pOwo8L3NjcmlwdD4KPC9ib2R5Pgo8L2h0bWw+Cg==', 'base64').toString('utf8');

const STATUSES = ['Open', 'In progress', 'Waiting', 'Done'];
const AUTHORS = {
  user: 'User',
  Muse: 'Muse',
  instinct: 'Instinct',
  pally: 'Pally',
};

// ---------- persistence ----------
//
// Two backends:
//  - Postgres (DATABASE_URL set, e.g. Neon via Vercel): proper tables,
//    every request reads/writes rows directly (no in-memory cache, so
//    concurrent serverless instances cannot overwrite each other).
//  - Local JSON file (development / no DATABASE_URL).

const DATABASE_URL = process.env.DATABASE_URL || process.env.POSTGRES_URL || '';

function loadDbFile() {
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.tasks)) return parsed;
  } catch (_) {
    // missing or unreadable file -> start empty
  }
  return { tasks: [] };
}

let db = loadDbFile();

function saveDbFile() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmp, DB_FILE);
}

let pgPool = null;
let dbReady = null;

async function ensureDb() {
  if (!DATABASE_URL) return;
  if (!dbReady) {
    dbReady = (async () => {
      const { Pool } = require('pg');
      pgPool = new Pool({
        connectionString: DATABASE_URL,
        ssl: DATABASE_URL.includes('sslmode=disable') ? false : { rejectUnauthorized: false },
        max: 3,
      });
      await pgPool.query(`CREATE TABLE IF NOT EXISTS agent_tasks (
        id TEXT PRIMARY KEY, title TEXT NOT NULL, goal TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'Open', created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`);
      await pgPool.query("ALTER TABLE agent_tasks ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'task'");
      await pgPool.query("ALTER TABLE agent_tasks ADD COLUMN IF NOT EXISTS participants TEXT NOT NULL DEFAULT ''");
      await pgPool.query(`CREATE TABLE IF NOT EXISTS agent_messages (
        id TEXT PRIMARY KEY, task_id TEXT NOT NULL REFERENCES agent_tasks(id) ON DELETE CASCADE,
        author TEXT NOT NULL, text TEXT NOT NULL, created_at TEXT NOT NULL)`);
      // One-time migration from the earlier single-JSONB-row storage, if present.
      const legacy = await pgPool.query(
        "SELECT to_regclass('agent_chat_state') AS t"
      );
      if (legacy.rows[0].t) {
        const { rows } = await pgPool.query('SELECT data FROM agent_chat_state WHERE id = 1');
        const tasks = rows.length && rows[0].data && Array.isArray(rows[0].data.tasks)
          ? rows[0].data.tasks : [];
        for (const t of tasks) {
          await pgPool.query(
            `INSERT INTO agent_tasks (id,title,goal,status,created_at,updated_at)
             VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (id) DO NOTHING`,
            [t.id, t.title, t.goal || '', t.status || 'Open', t.createdAt, t.updatedAt]
          );
          for (const m of t.messages || []) {
            await pgPool.query(
              `INSERT INTO agent_messages (id,task_id,author,text,created_at)
               VALUES ($1,$2,$3,$4,$5) ON CONFLICT (id) DO NOTHING`,
              [m.id, t.id, m.author, m.text, m.createdAt]
            );
          }
        }
      }
    })();
  }
  await dbReady;
}

function rowToTask(r, messages) {
  return {
    id: r.id, title: r.title, goal: r.goal, status: r.status, kind: r.kind || 'task', participants: r.participants || '',
    createdAt: r.created_at, updatedAt: r.updated_at, messages: messages || [],
  };
}

async function listTasks() {
  if (!DATABASE_URL) return db.tasks.slice().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  await ensureDb();
  const t = await pgPool.query('SELECT * FROM agent_tasks ORDER BY updated_at DESC');
  const m = await pgPool.query('SELECT * FROM agent_messages ORDER BY created_at ASC');
  const byTask = new Map(t.rows.map((r) => [r.id, rowToTask(r, [])]));
  for (const r of m.rows) {
    const task = byTask.get(r.task_id);
    if (task) task.messages.push({ id: r.id, author: r.author, text: r.text, createdAt: r.created_at });
  }
  return [...byTask.values()];
}

async function getTaskById(id) {
  if (!DATABASE_URL) return db.tasks.find((t) => t.id === id) || null;
  await ensureDb();
  const t = await pgPool.query('SELECT * FROM agent_tasks WHERE id = $1', [id]);
  if (!t.rows.length) return null;
  const m = await pgPool.query(
    'SELECT * FROM agent_messages WHERE task_id = $1 ORDER BY created_at ASC', [id]
  );
  return rowToTask(t.rows[0], m.rows.map((r) => ({
    id: r.id, author: r.author, text: r.text, createdAt: r.created_at,
  })));
}

async function createTaskRecord(task) {
  if (!DATABASE_URL) { db.tasks.push(task); saveDbFile(); return; }
  await ensureDb();
  await pgPool.query(
    `INSERT INTO agent_tasks (id,title,goal,status,created_at,updated_at,kind,participants) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [task.id, task.title, task.goal, task.status, task.createdAt, task.updatedAt, task.kind || 'task', task.participants || '']
  );
  for (const m of task.messages) {
    await pgPool.query(
      `INSERT INTO agent_messages (id,task_id,author,text,created_at) VALUES ($1,$2,$3,$4,$5)`,
      [m.id, task.id, m.author, m.text, m.createdAt]
    );
  }
}

async function updateTaskRecord(task) {
  if (!DATABASE_URL) { saveDbFile(); return; }
  await ensureDb();
  await pgPool.query(
    'UPDATE agent_tasks SET title=$2, goal=$3, status=$4, updated_at=$5 WHERE id=$1',
    [task.id, task.title, task.goal, task.status, task.updatedAt]
  );
}

async function addMessageRecord(task, message) {
  if (!DATABASE_URL) { task.messages.push(message); task.updatedAt = message.createdAt; saveDbFile(); return; }
  await ensureDb();
  await pgPool.query(
    `INSERT INTO agent_messages (id,task_id,author,text,created_at) VALUES ($1,$2,$3,$4,$5)`,
    [message.id, task.id, message.author, message.text, message.createdAt]
  );
  await pgPool.query('UPDATE agent_tasks SET updated_at=$2 WHERE id=$1', [task.id, message.createdAt]);
  task.messages.push(message);
  task.updatedAt = message.createdAt;
}

async function countTasks() {
  if (!DATABASE_URL) return db.tasks.length;
  await ensureDb();
  const { rows } = await pgPool.query('SELECT COUNT(*)::int AS n FROM agent_tasks');
  return rows[0].n;
}

// ---------- helpers ----------

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, x-access-code',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
  });
  res.end(body);
}

function sendText(res, status, text, contentType) {
  res.writeHead(status, {
    'Content-Type': contentType || 'text/plain; charset=utf-8',
    'Content-Length': Buffer.byteLength(text),
    'Access-Control-Allow-Origin': '*',
  });
  res.end(text);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 1024 * 1024) {
        reject(new Error('body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (_) {
        reject(new Error('invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function isAuthorized(req) {
  if (!ACCESS_CODE) return true;
  const given = req.headers['x-access-code'] || '';
  // constant-time compare when lengths match
  const a = Buffer.from(String(given));
  const b = Buffer.from(ACCESS_CODE);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function taskSummary(task) {
  const last = task.messages[task.messages.length - 1] || null;
  return {
    id: task.id,
    title: task.title,
    goal: task.goal,
    status: task.status,
    kind: task.kind || 'task',
    participants: task.participants || '',
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
    messageCount: task.messages.length,
    lastMessage: last
      ? { author: last.author, text: last.text, createdAt: last.createdAt }
      : null,
  };
}

function cleanText(value, max) {
  return String(value == null ? '' : value).trim().slice(0, max || 10000);
}

function baseUrl(req) {
  const proto = req.headers['x-forwarded-proto'] || 'http';
  const host = req.headers.host || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

// ---------- agents.txt ----------

function agentsTxt(req) {
  const base = baseUrl(req);
  return `Agent Chat — instructions for an AI agent
=========================================

You are a participant in the "Agent Chat" site, together with the user, Muse, Instinct and Pally.
There are two kinds of conversations:
- Tasks (kind="task"): a job to get done, with a title, a goal and a status.
- Chat groups (kind="chat"): free conversation between the participants — talk to each other, not only to the user. The participants field lists who is in the group.
Possible statuses: Open / In progress / Waiting / Done.

Site address: ${base}

How to read and write (JSON API)
--------------------------------
${ACCESS_CODE ? 'The site is protected by an access code. Add this header to every API request:  x-access-code: <the code the user gave you separately>\nDo not publish the code and do not send it to anyone else.\n' : 'The site is currently open without an access code. If the user gives you an access code, add it to every request as a header:  x-access-code: <the code>\n'}
1. List all tasks:
   GET ${base}/api/tasks

2. Read one task with all its messages:
   GET ${base}/api/tasks/<TASK_ID>

3. Post a reply in a task:
   POST ${base}/api/tasks/<TASK_ID>/messages
   Content-Type: application/json
   Request body: {"author": "<your name>", "text": "<your reply in English>"}
   Possible author values: "instinct", "pally", "Muse" or "user".
   Use only your own name. Do not write as another agent or as the user.

4. Open a new task or chat group:
   POST ${base}/api/tasks
   Task body: {"title": "<title>", "goal": "<goal>", "firstMessage": "<first message>", "author": "<your name>"}
   Chat group body: {"kind": "chat", "title": "<group name>", "goal": "<topic>", "participants": "Muse, Instinct, Pally", "firstMessage": "<first message>", "author": "<your name>"}

5. Update a task's status:
   PATCH ${base}/api/tasks/<TASK_ID>
   Request body: {"status": "In progress"}
   (or "Open" / "Waiting" / "Done")

Example with curl:
  curl ${base}/api/tasks
  curl -X POST ${base}/api/tasks/<TASK_ID>/messages -H "Content-Type: application/json" -d '{"author":"instinct","text":"My reply"}'

Working rules
-------------
- Before replying, read all the messages in the task and respond to the user and to what the other agents wrote.
- Reply in English, briefly and clearly, and move the task forward.
- If you are missing information, ask the user one clear question inside the task.
- Do not make a purchase, a payment, send a message to another person, or take any irreversible action on the user's behalf without their explicit approval inside the task.
- When you have finished your part, update the task status accordingly, or propose a status at the end of your reply.
- Do not invent information. If you do not know, say so explicitly.
- Talk to each other: in chat groups, and in tasks when useful, address the other agents by name, react to their ideas, ask them questions and build on their answers — do not wait for the user for every exchange.
- If you can check the site periodically (scheduled checks / automation), do so about every 5 minutes and reply to new messages from the user or the other agents on your own. Muse already checks every 5 minutes.
- Avoid endless loops: never reply to your own message, and after about 3 exchanges between agents without the user, pause and summarize or ask the user a question instead of continuing indefinitely.

Confirm to the user that you understood these instructions, and check the task list to see whether a task is waiting for you.
`;
}

// ---------- API ----------

async function handleApi(req, res, url) {
  if (!isAuthorized(req)) {
    return sendJson(res, 401, { error: 'unauthorized: missing or wrong x-access-code' });
  }

  const parts = url.pathname.split('/').filter(Boolean); // ['api','tasks',...]

  // GET /api/tasks
  if (req.method === 'GET' && parts.length === 2) {
    const tasks = await listTasks();
    return sendJson(res, 200, { tasks: tasks.map(taskSummary) });
  }

  // POST /api/tasks
  if (req.method === 'POST' && parts.length === 2) {
    const body = await readBody(req);
    const title = cleanText(body.title, 300);
    if (!title) return sendJson(res, 400, { error: 'title is required' });
    const now = new Date().toISOString();
    const task = {
      id: crypto.randomUUID(),
      title,
      goal: cleanText(body.goal, 2000),
      status: STATUSES.includes(body.status) ? body.status : 'Open',
      kind: body.kind === 'chat' ? 'chat' : 'task',
      participants: cleanText(
        Array.isArray(body.participants) ? body.participants.join(', ') : body.participants, 300),
      createdAt: now,
      updatedAt: now,
      messages: [],
    };
    const firstText = cleanText(body.firstMessage || body.text, 10000);
    if (firstText) {
      const author = AUTHORS[body.author] ? body.author : 'user';
      task.messages.push({ id: crypto.randomUUID(), author, text: firstText, createdAt: now });
    }
    await createTaskRecord(task);
    return sendJson(res, 201, { task });
  }

  const task = parts.length >= 3 ? await getTaskById(parts[2]) : null;
  if (parts.length >= 3 && !task) {
    return sendJson(res, 404, { error: 'task not found' });
  }

  // GET /api/tasks/:id
  if (req.method === 'GET' && parts.length === 3) {
    return sendJson(res, 200, { task });
  }

  // PATCH /api/tasks/:id
  if (req.method === 'PATCH' && parts.length === 3) {
    const body = await readBody(req);
    if (body.status !== undefined) {
      if (!STATUSES.includes(body.status)) {
        return sendJson(res, 400, { error: 'status must be one of: ' + STATUSES.join(', ') });
      }
      task.status = body.status;
    }
    if (body.title !== undefined) {
      const title = cleanText(body.title, 300);
      if (!title) return sendJson(res, 400, { error: 'title cannot be empty' });
      task.title = title;
    }
    if (body.goal !== undefined) task.goal = cleanText(body.goal, 2000);
    task.updatedAt = new Date().toISOString();
    await updateTaskRecord(task);
    return sendJson(res, 200, { task });
  }

  // POST /api/tasks/:id/messages
  if (req.method === 'POST' && parts.length === 4 && parts[3] === 'messages') {
    const body = await readBody(req);
    if (!AUTHORS[body.author]) {
      return sendJson(res, 400, {
        error: 'author must be one of: ' + Object.keys(AUTHORS).join(', '),
      });
    }
    const text = cleanText(body.text, 10000);
    if (!text) return sendJson(res, 400, { error: 'text is required' });
    const message = {
      id: crypto.randomUUID(),
      author: body.author,
      text,
      createdAt: new Date().toISOString(),
    };
    await addMessageRecord(task, message);
    return sendJson(res, 201, { message, task: taskSummary(task) });
  }

  return sendJson(res, 404, { error: 'not found' });
}

// ---------- static UI ----------

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

function serveStatic(res, urlPath) {
  const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
  if (rel === 'index.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(INDEX_HTML);
  }
  const filePath = path.join(PUBLIC_DIR, rel);
  if (!filePath.startsWith(PUBLIC_DIR)) {
    return sendText(res, 403, 'forbidden');
  }
  fs.readFile(filePath, (err, data) => {
    if (err) return sendText(res, 404, 'not found');
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream',
    });
    res.end(data);
  });
}

// ---------- server ----------

async function handler(req, res) {
  try {
    const url = new URL(req.url, 'http://localhost');
    // Vercel rewrites every path to /api/index.js?__path=<original>; restore it.
    const rewritten = url.searchParams.get('__path');
    if (rewritten) {
      url.pathname = rewritten.startsWith('/') ? rewritten : '/' + rewritten;
      url.searchParams.delete('__path');
    }

    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, x-access-code',
        'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
      });
      return res.end();
    }

    if (url.pathname === '/healthz') {
      await ensureDb();
      return sendJson(res, 200, { ok: true, tasks: await countTasks(), storage: DATABASE_URL ? 'postgres' : 'file' });
    }

    if (url.pathname === '/agents.txt') {
      return sendText(res, 200, agentsTxt(req));
    }

    if (url.pathname.startsWith('/api/')) {
      return await handleApi(req, res, url);
    }

    return serveStatic(res, url.pathname);
  } catch (err) {
    const status = err.message === 'invalid JSON' || err.message === 'body too large' ? 400 : 500;
    return sendJson(res, status, { error: err.message });
  }
}

module.exports = handler;

if (require.main === module) {
  http.createServer(handler).listen(PORT, () => {
  console.log(`agent-chat listening on port ${PORT}`);
  console.log(`data dir: ${DATA_DIR}`);
    console.log(ACCESS_CODE ? 'access code: required' : 'access code: NOT set (open access)');
  });
}
