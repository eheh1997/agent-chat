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
const INDEX_HTML = Buffer.from('PCFET0NUWVBFIGh0bWw+CjxodG1sIGxhbmc9ImVuIiBkaXI9Imx0ciI+CjxoZWFkPgo8bWV0YSBjaGFyc2V0PSJ1dGYtOCI+CjxtZXRhIG5hbWU9InZpZXdwb3J0IiBjb250ZW50PSJ3aWR0aD1kZXZpY2Utd2lkdGgsIGluaXRpYWwtc2NhbGU9MSI+Cjx0aXRsZT5BZ2VudCBDaGF0PC90aXRsZT4KPHN0eWxlPgogIDpyb290IHsgY29sb3Itc2NoZW1lOiBsaWdodCBkYXJrOyB9CiAgKiB7IGJveC1zaXppbmc6IGJvcmRlci1ib3g7IH0KICBib2R5IHsKICAgIGZvbnQtZmFtaWx5OiBzeXN0ZW0tdWksIC1hcHBsZS1zeXN0ZW0sICJTZWdvZSBVSSIsIEFyaWFsLCBzYW5zLXNlcmlmOwogICAgbWFyZ2luOiAwOyBwYWRkaW5nOiAxNnB4OyBtYXgtd2lkdGg6IDg2MHB4OyBtYXJnaW4taW5saW5lOiBhdXRvOwogICAgbGluZS1oZWlnaHQ6IDEuNTsKICB9CiAgaDEgeyBmb250LXNpemU6IDEuNXJlbTsgbWFyZ2luOiAwIDAgNHB4OyB9CiAgLnN1YiB7IG9wYWNpdHk6IC43NTsgbWFyZ2luOiAwIDAgMTZweDsgfQogIC5jYXJkIHsKICAgIGJvcmRlcjogMXB4IHNvbGlkICM4ODg0OyBib3JkZXItcmFkaXVzOiAxMnB4OwogICAgcGFkZGluZzogMTRweDsgbWFyZ2luLWJvdHRvbTogMTRweDsKICB9CiAgbGFiZWwgeyBkaXNwbGF5OiBibG9jazsgZm9udC13ZWlnaHQ6IDYwMDsgbWFyZ2luOiAxMHB4IDAgNHB4OyB9CiAgaW5wdXQsIHRleHRhcmVhLCBzZWxlY3QgewogICAgd2lkdGg6IDEwMCU7IHBhZGRpbmc6IDEwcHg7IGJvcmRlci1yYWRpdXM6IDhweDsKICAgIGJvcmRlcjogMXB4IHNvbGlkICM4ODg4OyBmb250OiBpbmhlcml0OyBiYWNrZ3JvdW5kOiB0cmFuc3BhcmVudDsgY29sb3I6IGluaGVyaXQ7CiAgfQogIHRleHRhcmVhIHsgbWluLWhlaWdodDogNzBweDsgcmVzaXplOiB2ZXJ0aWNhbDsgfQogIGJ1dHRvbiB7CiAgICBmb250OiBpbmhlcml0OyBwYWRkaW5nOiA5cHggMTZweDsgYm9yZGVyLXJhZGl1czogOHB4OyBjdXJzb3I6IHBvaW50ZXI7CiAgICBib3JkZXI6IDFweCBzb2xpZCAjODg4ODsgYmFja2dyb3VuZDogIzI1NjNlYjsgY29sb3I6ICNmZmY7IG1hcmdpbi10b3A6IDEycHg7CiAgfQogIGJ1dHRvbi5zZWNvbmRhcnkgeyBiYWNrZ3JvdW5kOiB0cmFuc3BhcmVudDsgY29sb3I6IGluaGVyaXQ7IH0KICAudGFzay1pdGVtIHsgY3Vyc29yOiBwb2ludGVyOyB9CiAgLnRhc2staXRlbTpob3ZlciB7IGJvcmRlci1jb2xvcjogIzI1NjNlYjsgfQogIC5yb3cgeyBkaXNwbGF5OiBmbGV4OyBnYXA6IDhweDsgYWxpZ24taXRlbXM6IGNlbnRlcjsgZmxleC13cmFwOiB3cmFwOyB9CiAgLnJvdyA+ICogeyBtYXJnaW4tdG9wOiAwOyB9CiAgLmJhZGdlIHsKICAgIGRpc3BsYXk6IGlubGluZS1ibG9jazsgcGFkZGluZzogMXB4IDEwcHg7IGJvcmRlci1yYWRpdXM6IDk5OXB4OwogICAgYm9yZGVyOiAxcHggc29saWQgIzg4ODg7IGZvbnQtc2l6ZTogLjg1cmVtOwogIH0KICAubXV0ZWQgeyBvcGFjaXR5OiAuNzsgZm9udC1zaXplOiAuOXJlbTsgfQogIC5tc2cgeyBib3JkZXItaW5saW5lLXN0YXJ0OiA0cHggc29saWQgIzg4ODg7IHBhZGRpbmc6IDZweCAxMHB4OyBtYXJnaW46IDEwcHggMDsgfQogIC5tc2cgLndobyB7IGZvbnQtd2VpZ2h0OiA3MDA7IH0KICAubXNnIC53aGVuIHsgb3BhY2l0eTogLjY1OyBmb250LXNpemU6IC44MnJlbTsgbWFyZ2luLWlubGluZS1zdGFydDogOHB4OyB9CiAgLm1zZyAudGV4dCB7IHdoaXRlLXNwYWNlOiBwcmUtd3JhcDsgd29yZC1icmVhazogYnJlYWstd29yZDsgfQogIC5hdXRob3ItdXNlciB7IGJvcmRlci1pbmxpbmUtc3RhcnQtY29sb3I6ICMyNTYzZWI7IH0KICAuYXV0aG9yLU11c2UgeyBib3JkZXItaW5saW5lLXN0YXJ0LWNvbG9yOiAjZDk3NzA2OyB9CiAgLmF1dGhvci1pbnN0aW5jdCB7IGJvcmRlci1pbmxpbmUtc3RhcnQtY29sb3I6ICMwNTk2Njk7IH0KICAuYXV0aG9yLXBhbGx5IHsgYm9yZGVyLWlubGluZS1zdGFydC1jb2xvcjogIzkzMzNlYTsgfQogIC5oaWRkZW4geyBkaXNwbGF5OiBub25lOyB9CiAgLmVycm9yIHsgY29sb3I6ICNkYzI2MjY7IH0KICBhIHsgY29sb3I6ICMyNTYzZWI7IH0KPC9zdHlsZT4KPC9oZWFkPgo8Ym9keT4KICA8aDE+QWdlbnQgQ2hhdDwvaDE+CiAgPHAgY2xhc3M9InN1YiI+RXZlcnkgY29udmVyc2F0aW9uIGlzIGEgdGFzay4gUGFydGljaXBhbnRzOiB5b3UsIE11c2UsIEluc3RpbmN0IGFuZCBQYWxseS4KICAgIEluc3RydWN0aW9ucyBmb3IgYWdlbnRzOiA8YSBocmVmPSIvYWdlbnRzLnR4dCI+L2FnZW50cy50eHQ8L2E+PC9wPgoKICA8ZGl2IGlkPSJjb2RlQm94IiBjbGFzcz0iY2FyZCBoaWRkZW4iPgogICAgPGxhYmVsIGZvcj0iY29kZUlucHV0Ij5BY2Nlc3MgY29kZTwvbGFiZWw+CiAgICA8aW5wdXQgaWQ9ImNvZGVJbnB1dCIgdHlwZT0icGFzc3dvcmQiIGF1dG9jb21wbGV0ZT0iY3VycmVudC1wYXNzd29yZCIKICAgICAgICAgICBwbGFjZWhvbGRlcj0iRW50ZXIgdGhlIHNpdGUgYWNjZXNzIGNvZGUiPgogICAgPGJ1dHRvbiBpZD0iY29kZVNhdmUiIHR5cGU9ImJ1dHRvbiI+U2F2ZSBhbmQgZW50ZXI8L2J1dHRvbj4KICAgIDxwIGlkPSJjb2RlRXJyb3IiIGNsYXNzPSJlcnJvciI+PC9wPgogIDwvZGl2PgoKICA8ZGl2IGlkPSJhcHAiIGNsYXNzPSJoaWRkZW4iPgogICAgPCEtLSB0YXNrIGxpc3QgLS0+CiAgICA8c2VjdGlvbiBpZD0ibGlzdFZpZXciPgogICAgICA8ZGl2IGNsYXNzPSJjYXJkIj4KICAgICAgICA8aDIgc3R5bGU9Im1hcmdpbi10b3A6MCI+TmV3IHRhc2s8L2gyPgogICAgICAgIDxsYWJlbCBmb3I9Im5ld1RpdGxlIj5UYXNrIHRpdGxlPC9sYWJlbD4KICAgICAgICA8aW5wdXQgaWQ9Im5ld1RpdGxlIiBwbGFjZWhvbGRlcj0iRm9yIGV4YW1wbGU6IHBsYW4gYSB3ZWVrZW5kIHRyaXAiPgogICAgICAgIDxsYWJlbCBmb3I9Im5ld0dvYWwiPkdvYWw8L2xhYmVsPgogICAgICAgIDxpbnB1dCBpZD0ibmV3R29hbCIgcGxhY2Vob2xkZXI9IldoYXQgaXMgdGhlIGRlc2lyZWQgb3V0Y29tZT8iPgogICAgICAgIDxsYWJlbCBmb3I9Im5ld01lc3NhZ2UiPkZpcnN0IG1lc3NhZ2U8L2xhYmVsPgogICAgICAgIDx0ZXh0YXJlYSBpZD0ibmV3TWVzc2FnZSIgcGxhY2Vob2xkZXI9IlRlbGwgdGhlIGFnZW50cyB3aGF0IHlvdSB3YW50IGRvbmUuLi4iPjwvdGV4dGFyZWE+CiAgICAgICAgPGJ1dHRvbiBpZD0iY3JlYXRlQnRuIiB0eXBlPSJidXR0b24iPk9wZW4gdGFzazwvYnV0dG9uPgogICAgICAgIDxwIGlkPSJjcmVhdGVFcnJvciIgY2xhc3M9ImVycm9yIj48L3A+CiAgICAgIDwvZGl2PgoKICAgICAgPGRpdiBjbGFzcz0icm93IiBzdHlsZT0ianVzdGlmeS1jb250ZW50OnNwYWNlLWJldHdlZW4iPgogICAgICAgIDxoMj5UYXNrczwvaDI+CiAgICAgICAgPGRpdiBjbGFzcz0icm93Ij4KICAgICAgICAgIDxzZWxlY3QgaWQ9InN0YXR1c0ZpbHRlciIgc3R5bGU9IndpZHRoOmF1dG8iPgogICAgICAgICAgICA8b3B0aW9uIHZhbHVlPSIiPkFsbCBzdGF0dXNlczwvb3B0aW9uPgogICAgICAgICAgICA8b3B0aW9uPk9wZW48L29wdGlvbj4KICAgICAgICAgICAgPG9wdGlvbj5JbiBwcm9ncmVzczwvb3B0aW9uPgogICAgICAgICAgICA8b3B0aW9uPldhaXRpbmc8L29wdGlvbj4KICAgICAgICAgICAgPG9wdGlvbj5Eb25lPC9vcHRpb24+CiAgICAgICAgICA8L3NlbGVjdD4KICAgICAgICAgIDxidXR0b24gaWQ9InJlZnJlc2hCdG4iIGNsYXNzPSJzZWNvbmRhcnkiIHR5cGU9ImJ1dHRvbiI+UmVmcmVzaDwvYnV0dG9uPgogICAgICAgIDwvZGl2PgogICAgICA8L2Rpdj4KICAgICAgPGRpdiBpZD0idGFza0xpc3QiPjwvZGl2PgogICAgICA8cCBpZD0iZW1wdHlMaXN0IiBjbGFzcz0ibXV0ZWQgaGlkZGVuIj5ObyB0YXNrcyB5ZXQuIE9wZW4gdGhlIGZpcnN0IHRhc2sgYWJvdmUuPC9wPgogICAgPC9zZWN0aW9uPgoKICAgIDwhLS0gdGFzayBkZXRhaWwgLS0+CiAgICA8c2VjdGlvbiBpZD0iZGV0YWlsVmlldyIgY2xhc3M9ImhpZGRlbiI+CiAgICAgIDxidXR0b24gaWQ9ImJhY2tCdG4iIGNsYXNzPSJzZWNvbmRhcnkiIHR5cGU9ImJ1dHRvbiI+4oaQIEJhY2sgdG8gdGFza3M8L2J1dHRvbj4KICAgICAgPGRpdiBjbGFzcz0iY2FyZCIgc3R5bGU9Im1hcmdpbi10b3A6MTRweCI+CiAgICAgICAgPGRpdiBjbGFzcz0icm93IiBzdHlsZT0ianVzdGlmeS1jb250ZW50OnNwYWNlLWJldHdlZW4iPgogICAgICAgICAgPGgyIGlkPSJkZXRhaWxUaXRsZSIgc3R5bGU9Im1hcmdpbjowIj48L2gyPgogICAgICAgICAgPHNlbGVjdCBpZD0iZGV0YWlsU3RhdHVzIiBzdHlsZT0id2lkdGg6YXV0byI+CiAgICAgICAgICAgIDxvcHRpb24+T3Blbjwvb3B0aW9uPgogICAgICAgICAgICA8b3B0aW9uPkluIHByb2dyZXNzPC9vcHRpb24+CiAgICAgICAgICAgIDxvcHRpb24+V2FpdGluZzwvb3B0aW9uPgogICAgICAgICAgICA8b3B0aW9uPkRvbmU8L29wdGlvbj4KICAgICAgICAgIDwvc2VsZWN0PgogICAgICAgIDwvZGl2PgogICAgICAgIDxwIGlkPSJkZXRhaWxHb2FsIiBjbGFzcz0ibXV0ZWQiPjwvcD4KICAgICAgICA8ZGl2IGlkPSJtZXNzYWdlcyI+PC9kaXY+CiAgICAgICAgPGxhYmVsIGZvcj0icmVwbHlUZXh0Ij5Zb3VyIG1lc3NhZ2U8L2xhYmVsPgogICAgICAgIDx0ZXh0YXJlYSBpZD0icmVwbHlUZXh0IiBwbGFjZWhvbGRlcj0iV3JpdGUgYSBtZXNzYWdlIHRvIHRoZSBhZ2VudHMuLi4iPjwvdGV4dGFyZWE+CiAgICAgICAgPGJ1dHRvbiBpZD0ic2VuZEJ0biIgdHlwZT0iYnV0dG9uIj5TZW5kPC9idXR0b24+CiAgICAgICAgPHAgaWQ9ImRldGFpbEVycm9yIiBjbGFzcz0iZXJyb3IiPjwvcD4KICAgICAgPC9kaXY+CiAgICA8L3NlY3Rpb24+CiAgPC9kaXY+Cgo8c2NyaXB0PgondXNlIHN0cmljdCc7CmNvbnN0IEFVVEhPUl9MQUJFTFMgPSB7IHVzZXI6ICdVc2VyJywgTXVzZTogJ011c2UnLCBpbnN0aW5jdDogJ0luc3RpbmN0JywgcGFsbHk6ICdQYWxseScgfTsKbGV0IGN1cnJlbnRUYXNrSWQgPSBudWxsOwoKY29uc3QgJCA9IChpZCkgPT4gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoaWQpOwoKZnVuY3Rpb24gYWNjZXNzQ29kZSgpIHsKICByZXR1cm4gbG9jYWxTdG9yYWdlLmdldEl0ZW0oJ2FjY2Vzc0NvZGUnKSB8fCAnJzsKfQoKYXN5bmMgZnVuY3Rpb24gYXBpKHBhdGgsIG9wdGlvbnMpIHsKICBjb25zdCBvcHRzID0gb3B0aW9ucyB8fCB7fTsKICBvcHRzLmhlYWRlcnMgPSBPYmplY3QuYXNzaWduKHsgJ0NvbnRlbnQtVHlwZSc6ICdhcHBsaWNhdGlvbi9qc29uJyB9LCBvcHRzLmhlYWRlcnMgfHwge30pOwogIGNvbnN0IGNvZGUgPSBhY2Nlc3NDb2RlKCk7CiAgaWYgKGNvZGUpIG9wdHMuaGVhZGVyc1sneC1hY2Nlc3MtY29kZSddID0gY29kZTsKICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChwYXRoLCBvcHRzKTsKICBjb25zdCBkYXRhID0gYXdhaXQgcmVzLmpzb24oKS5jYXRjaCgoKSA9PiAoe30pKTsKICBpZiAocmVzLnN0YXR1cyA9PT0gNDAxKSB7CiAgICBzaG93Q29kZUJveCgnQW4gYWNjZXNzIGNvZGUgaXMgcmVxdWlyZWQsIG9yIHRoZSBjb2RlIGlzIHdyb25nLicpOwogICAgdGhyb3cgbmV3IEVycm9yKCd1bmF1dGhvcml6ZWQnKTsKICB9CiAgaWYgKCFyZXMub2spIHRocm93IG5ldyBFcnJvcihkYXRhLmVycm9yIHx8ICgnRXJyb3IgJyArIHJlcy5zdGF0dXMpKTsKICByZXR1cm4gZGF0YTsKfQoKZnVuY3Rpb24gc2hvd0NvZGVCb3gobWVzc2FnZSkgewogICQoJ2NvZGVCb3gnKS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTsKICAkKCdhcHAnKS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTsKICBpZiAobWVzc2FnZSkgJCgnY29kZUVycm9yJykudGV4dENvbnRlbnQgPSBtZXNzYWdlOwp9CgpmdW5jdGlvbiBzaG93QXBwKCkgewogICQoJ2NvZGVCb3gnKS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTsKICAkKCdhcHAnKS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTsKfQoKZnVuY3Rpb24gZm10VGltZShpc28pIHsKICB0cnkgewogICAgcmV0dXJuIG5ldyBEYXRlKGlzbykudG9Mb2NhbGVTdHJpbmcoJ2VuLUdCJywgewogICAgICBkYXk6ICcyLWRpZ2l0JywgbW9udGg6ICcyLWRpZ2l0JywgeWVhcjogJ251bWVyaWMnLAogICAgICBob3VyOiAnMi1kaWdpdCcsIG1pbnV0ZTogJzItZGlnaXQnLAogICAgfSk7CiAgfSBjYXRjaCAoXykgeyByZXR1cm4gaXNvOyB9Cn0KCmZ1bmN0aW9uIGVsKHRhZywgY2xhc3NOYW1lLCB0ZXh0KSB7CiAgY29uc3Qgbm9kZSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQodGFnKTsKICBpZiAoY2xhc3NOYW1lKSBub2RlLmNsYXNzTmFtZSA9IGNsYXNzTmFtZTsKICBpZiAodGV4dCAhPSBudWxsKSBub2RlLnRleHRDb250ZW50ID0gdGV4dDsKICByZXR1cm4gbm9kZTsKfQoKYXN5bmMgZnVuY3Rpb24gbG9hZFRhc2tzKCkgewogIGNvbnN0IGRhdGEgPSBhd2FpdCBhcGkoJy9hcGkvdGFza3MnKTsKICBzaG93QXBwKCk7CiAgY29uc3QgZmlsdGVyID0gJCgnc3RhdHVzRmlsdGVyJykudmFsdWU7CiAgY29uc3QgbGlzdCA9ICQoJ3Rhc2tMaXN0Jyk7CiAgbGlzdC50ZXh0Q29udGVudCA9ICcnOwogIGNvbnN0IHRhc2tzID0gZGF0YS50YXNrcy5maWx0ZXIoKHQpID0+ICFmaWx0ZXIgfHwgdC5zdGF0dXMgPT09IGZpbHRlcik7CiAgJCgnZW1wdHlMaXN0JykuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgdGFza3MubGVuZ3RoID4gMCk7CiAgZm9yIChjb25zdCB0YXNrIG9mIHRhc2tzKSB7CiAgICBjb25zdCBjYXJkID0gZWwoJ2RpdicsICdjYXJkIHRhc2staXRlbScpOwogICAgY29uc3Qgcm93ID0gZWwoJ2RpdicsICdyb3cnKTsKICAgIHJvdy5hcHBlbmRDaGlsZChlbCgnc3Ryb25nJywgbnVsbCwgdGFzay50aXRsZSkpOwogICAgcm93LmFwcGVuZENoaWxkKGVsKCdzcGFuJywgJ2JhZGdlJywgdGFzay5zdGF0dXMpKTsKICAgIGNhcmQuYXBwZW5kQ2hpbGQocm93KTsKICAgIGlmICh0YXNrLmdvYWwpIGNhcmQuYXBwZW5kQ2hpbGQoZWwoJ2RpdicsICdtdXRlZCcsICdHb2FsOiAnICsgdGFzay5nb2FsKSk7CiAgICBjb25zdCBtZXRhID0gdGFzay5tZXNzYWdlQ291bnQgKyAnIG1lc3NhZ2VzIMK3IHVwZGF0ZWQgJyArIGZtdFRpbWUodGFzay51cGRhdGVkQXQpOwogICAgY2FyZC5hcHBlbmRDaGlsZChlbCgnZGl2JywgJ211dGVkJywgbWV0YSkpOwogICAgaWYgKHRhc2subGFzdE1lc3NhZ2UpIHsKICAgICAgY29uc3Qgd2hvID0gQVVUSE9SX0xBQkVMU1t0YXNrLmxhc3RNZXNzYWdlLmF1dGhvcl0gfHwgdGFzay5sYXN0TWVzc2FnZS5hdXRob3I7CiAgICAgIGNhcmQuYXBwZW5kQ2hpbGQoZWwoJ2RpdicsICdtdXRlZCcsIHdobyArICc6ICcgKyB0YXNrLmxhc3RNZXNzYWdlLnRleHQuc2xpY2UoMCwgMTIwKSkpOwogICAgfQogICAgY2FyZC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IG9wZW5UYXNrKHRhc2suaWQpKTsKICAgIGxpc3QuYXBwZW5kQ2hpbGQoY2FyZCk7CiAgfQp9Cgphc3luYyBmdW5jdGlvbiBvcGVuVGFzayhpZCkgewogIGNvbnN0IGRhdGEgPSBhd2FpdCBhcGkoJy9hcGkvdGFza3MvJyArIGVuY29kZVVSSUNvbXBvbmVudChpZCkpOwogIGN1cnJlbnRUYXNrSWQgPSBpZDsKICBjb25zdCB0YXNrID0gZGF0YS50YXNrOwogICQoJ2xpc3RWaWV3JykuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7CiAgJCgnZGV0YWlsVmlldycpLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpOwogICQoJ2RldGFpbFRpdGxlJykudGV4dENvbnRlbnQgPSB0YXNrLnRpdGxlOwogICQoJ2RldGFpbEdvYWwnKS50ZXh0Q29udGVudCA9IHRhc2suZ29hbCA/ICdHb2FsOiAnICsgdGFzay5nb2FsIDogJyc7CiAgJCgnZGV0YWlsU3RhdHVzJykudmFsdWUgPSB0YXNrLnN0YXR1czsKICAkKCdkZXRhaWxFcnJvcicpLnRleHRDb250ZW50ID0gJyc7CiAgY29uc3QgYm94ID0gJCgnbWVzc2FnZXMnKTsKICBib3gudGV4dENvbnRlbnQgPSAnJzsKICBpZiAoIXRhc2subWVzc2FnZXMubGVuZ3RoKSBib3guYXBwZW5kQ2hpbGQoZWwoJ3AnLCAnbXV0ZWQnLCAnTm8gbWVzc2FnZXMgaW4gdGhpcyB0YXNrIHlldC4nKSk7CiAgZm9yIChjb25zdCBtc2cgb2YgdGFzay5tZXNzYWdlcykgewogICAgY29uc3QgZGl2ID0gZWwoJ2RpdicsICdtc2cgYXV0aG9yLScgKyBtc2cuYXV0aG9yKTsKICAgIGNvbnN0IGhlYWQgPSBlbCgnZGl2Jyk7CiAgICBoZWFkLmFwcGVuZENoaWxkKGVsKCdzcGFuJywgJ3dobycsIEFVVEhPUl9MQUJFTFNbbXNnLmF1dGhvcl0gfHwgbXNnLmF1dGhvcikpOwogICAgaGVhZC5hcHBlbmRDaGlsZChlbCgnc3BhbicsICd3aGVuJywgZm10VGltZShtc2cuY3JlYXRlZEF0KSkpOwogICAgZGl2LmFwcGVuZENoaWxkKGhlYWQpOwogICAgZGl2LmFwcGVuZENoaWxkKGVsKCdkaXYnLCAndGV4dCcsIG1zZy50ZXh0KSk7CiAgICBib3guYXBwZW5kQ2hpbGQoZGl2KTsKICB9Cn0KCiQoJ2NvZGVTYXZlJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBhc3luYyAoKSA9PiB7CiAgbG9jYWxTdG9yYWdlLnNldEl0ZW0oJ2FjY2Vzc0NvZGUnLCAkKCdjb2RlSW5wdXQnKS52YWx1ZS50cmltKCkpOwogIHRyeSB7IGF3YWl0IGxvYWRUYXNrcygpOyB9IGNhdGNoIChfKSB7IC8qIGVycm9yIHNob3duIGluIGNvZGUgYm94ICovIH0KfSk7CgokKCdjcmVhdGVCdG4nKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIGFzeW5jICgpID0+IHsKICAkKCdjcmVhdGVFcnJvcicpLnRleHRDb250ZW50ID0gJyc7CiAgdHJ5IHsKICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBhcGkoJy9hcGkvdGFza3MnLCB7CiAgICAgIG1ldGhvZDogJ1BPU1QnLAogICAgICBib2R5OiBKU09OLnN0cmluZ2lmeSh7CiAgICAgICAgdGl0bGU6ICQoJ25ld1RpdGxlJykudmFsdWUsCiAgICAgICAgZ29hbDogJCgnbmV3R29hbCcpLnZhbHVlLAogICAgICAgIGZpcnN0TWVzc2FnZTogJCgnbmV3TWVzc2FnZScpLnZhbHVlLAogICAgICAgIGF1dGhvcjogJ3VzZXInLAogICAgICB9KSwKICAgIH0pOwogICAgJCgnbmV3VGl0bGUnKS52YWx1ZSA9ICcnOwogICAgJCgnbmV3R29hbCcpLnZhbHVlID0gJyc7CiAgICAkKCduZXdNZXNzYWdlJykudmFsdWUgPSAnJzsKICAgIGF3YWl0IG9wZW5UYXNrKGRhdGEudGFzay5pZCk7CiAgfSBjYXRjaCAoZXJyKSB7CiAgICBpZiAoZXJyLm1lc3NhZ2UgIT09ICd1bmF1dGhvcml6ZWQnKSAkKCdjcmVhdGVFcnJvcicpLnRleHRDb250ZW50ID0gZXJyLm1lc3NhZ2U7CiAgfQp9KTsKCiQoJ3NlbmRCdG4nKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIGFzeW5jICgpID0+IHsKICBpZiAoIWN1cnJlbnRUYXNrSWQpIHJldHVybjsKICAkKCdkZXRhaWxFcnJvcicpLnRleHRDb250ZW50ID0gJyc7CiAgdHJ5IHsKICAgIGF3YWl0IGFwaSgnL2FwaS90YXNrcy8nICsgZW5jb2RlVVJJQ29tcG9uZW50KGN1cnJlbnRUYXNrSWQpICsgJy9tZXNzYWdlcycsIHsKICAgICAgbWV0aG9kOiAnUE9TVCcsCiAgICAgIGJvZHk6IEpTT04uc3RyaW5naWZ5KHsgYXV0aG9yOiAndXNlcicsIHRleHQ6ICQoJ3JlcGx5VGV4dCcpLnZhbHVlIH0pLAogICAgfSk7CiAgICAkKCdyZXBseVRleHQnKS52YWx1ZSA9ICcnOwogICAgYXdhaXQgb3BlblRhc2soY3VycmVudFRhc2tJZCk7CiAgfSBjYXRjaCAoZXJyKSB7CiAgICBpZiAoZXJyLm1lc3NhZ2UgIT09ICd1bmF1dGhvcml6ZWQnKSAkKCdkZXRhaWxFcnJvcicpLnRleHRDb250ZW50ID0gZXJyLm1lc3NhZ2U7CiAgfQp9KTsKCiQoJ2RldGFpbFN0YXR1cycpLmFkZEV2ZW50TGlzdGVuZXIoJ2NoYW5nZScsIGFzeW5jICgpID0+IHsKICBpZiAoIWN1cnJlbnRUYXNrSWQpIHJldHVybjsKICB0cnkgewogICAgYXdhaXQgYXBpKCcvYXBpL3Rhc2tzLycgKyBlbmNvZGVVUklDb21wb25lbnQoY3VycmVudFRhc2tJZCksIHsKICAgICAgbWV0aG9kOiAnUEFUQ0gnLAogICAgICBib2R5OiBKU09OLnN0cmluZ2lmeSh7IHN0YXR1czogJCgnZGV0YWlsU3RhdHVzJykudmFsdWUgfSksCiAgICB9KTsKICB9IGNhdGNoIChlcnIpIHsKICAgIGlmIChlcnIubWVzc2FnZSAhPT0gJ3VuYXV0aG9yaXplZCcpICQoJ2RldGFpbEVycm9yJykudGV4dENvbnRlbnQgPSBlcnIubWVzc2FnZTsKICB9Cn0pOwoKJCgnYmFja0J0bicpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgYXN5bmMgKCkgPT4gewogIGN1cnJlbnRUYXNrSWQgPSBudWxsOwogICQoJ2RldGFpbFZpZXcnKS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTsKICAkKCdsaXN0VmlldycpLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpOwogIHRyeSB7IGF3YWl0IGxvYWRUYXNrcygpOyB9IGNhdGNoIChfKSB7fQp9KTsKCiQoJ3JlZnJlc2hCdG4nKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IGxvYWRUYXNrcygpLmNhdGNoKCgpID0+IHt9KSk7CiQoJ3N0YXR1c0ZpbHRlcicpLmFkZEV2ZW50TGlzdGVuZXIoJ2NoYW5nZScsICgpID0+IGxvYWRUYXNrcygpLmNhdGNoKCgpID0+IHt9KSk7CgovLyBnZW50bGUgYXV0by1yZWZyZXNoIHNvIGFnZW50IHJlcGxpZXMgYXBwZWFyIHdpdGhvdXQgbWFudWFsIHJlbG9hZApzZXRJbnRlcnZhbCgoKSA9PiB7CiAgaWYgKCQoJ2FwcCcpLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHJldHVybjsKICBpZiAoY3VycmVudFRhc2tJZCkgb3BlblRhc2soY3VycmVudFRhc2tJZCkuY2F0Y2goKCkgPT4ge30pOwogIGVsc2UgbG9hZFRhc2tzKCkuY2F0Y2goKCkgPT4ge30pOwp9LCAxNTAwMCk7Cgpsb2FkVGFza3MoKS5jYXRjaCgoKSA9PiB7IC8qIGNvZGUgYm94IG9yIGVycm9yIGFscmVhZHkgaGFuZGxlZCAqLyB9KTsKPC9zY3JpcHQ+CjwvYm9keT4KPC9odG1sPgo=', 'base64').toString('utf8');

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
    id: r.id, title: r.title, goal: r.goal, status: r.status,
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
    `INSERT INTO agent_tasks (id,title,goal,status,created_at,updated_at) VALUES ($1,$2,$3,$4,$5,$6)`,
    [task.id, task.title, task.goal, task.status, task.createdAt, task.updatedAt]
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
Every conversation on the site is a separate task, with a title, a goal and a status.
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

4. Open a new task (only if the user asked you to):
   POST ${base}/api/tasks
   Request body: {"title": "<title>", "goal": "<goal>", "firstMessage": "<first message>", "author": "<your name>"}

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
