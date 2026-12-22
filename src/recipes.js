export const services = {
  storage: {title:'Storage', summary:'Open a selected file', detail:'Gives the app access to a selected file. For a shared notebook, the storage service also needs to know whose notes to open.'},
  reply: {title:'Reply broker', summary:'Return the result to the caller',detail:'Links each response to the request that started it. This matters when several people use the same app at once.'},
  identity: {title:'Identity', summary:'Identify the caller',detail:'Supplies the identity that storage relies on. Otherwise, a shared app could choose whose files to request.'},
  network: {title:'Network', summary:'Contact an external service',detail:'Allows the app to reach an external service. An offline app loses its network isolation when this connection is present.'},
};

export const layers = {
  app:{title:'WebAssembly app', detail:'Bring the code that does the work. A photo resizer needs to read one image and return a smaller one. Which services should it have?'},
  services:{title:'Services',detail:'Reusable components handle specific jobs. Each one can make a promise, such as returning a reply only to the caller who requested it. Its promise may depend on another service.'},
  kernel:{title:'seL4 kernel',detail:'The microkernel controls access between components. It enforces the permissions it receives. Kuzelan explores how to check that those permissions match the design.'},
  hardware:{title:'Hardware',detail:'The physical machine supplies memory and processing power. A proof for one processor and kernel configuration may depend on features that another machine lacks.'},
};

export const apps = {
  photo:{title:'Photo resizer',goal:'Resize one photo and return it without going online.', needs:['storage','reply'], success:'The app can open the chosen photo and send a thumbnail back to the caller. It has no network connection.'},
  notes:{title:'Shared notebook',goal:'Keep each person’s notes private on a shared device.', needs:['storage','reply','identity'], success:'Storage gets the caller’s identity and the broker returns the notes to that caller. The app stays offline.'},
  weather:{title:'Weather widget',goal:'Fetch a forecast and return it without opening local files.',needs:['reply','network'],success:'The widget can fetch a forecast and reply to the caller. It has no access to local files.'},
};

const missing = {
  storage:'The app needs storage to open a file.',
  reply:'The result has no route back to the caller. Add the reply broker.',
  identity:'Storage needs to know whose notes to open. Add identity so the app can’t choose another person’s name.',
  network:'The forecast comes from an external service. Add network access.',
};
export function check(app, chosen) {
  const absent = app.needs.find(id=>!chosen.includes(id));
  if(absent) return {issue:absent, description:missing[absent],action:'Add '+services[absent].title.toLowerCase()};
  const extra = chosen.find(id=>!app.needs.includes(id));
  if(extra) return {
    issue:extra,
    description:extra==='network' ? 'The app has a route online. Remove network access to keep it offline.' :
      extra==='storage' ? 'The widget can open files. It only needs a forecast.' : 'The app doesn’t need to know who the caller is.',
    action:'Remove '+services[extra].title.toLowerCase()
  };
  return {description:app.success};
}

// A service dependency differs from a direct connection to the application.
export function notebookLink(app, connected) {
  return app === apps.notes && connected.includes('storage') && connected.includes('identity');
}
