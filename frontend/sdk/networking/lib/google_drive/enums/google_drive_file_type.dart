enum GoogleDriveFileType {
  pdf('application/pdf'),
  jpeg('image/jpeg'),
  png('image/png'),
  gif('image/gif'),
  doc('application/msword'),
  docx('application/vnd.openxmlformats-officedocument.wordprocessingml.document'),
  txt('text/plain'),
  json('application/json'),
  dwg('application/acad'),
  dxf('image/vnd.dxf'),
  dwf('model/vnd.dwf'),
  unknown('application/octet-stream');

  const GoogleDriveFileType(this.mimeType);
  final String mimeType;

  static GoogleDriveFileType fromExtension(String extension) {
    switch (extension.toLowerCase()) {
      case 'pdf':
        return GoogleDriveFileType.pdf;
      case 'jpg':
      case 'jpeg':
        return GoogleDriveFileType.jpeg;
      case 'png':
        return GoogleDriveFileType.png;
      case 'gif':
        return GoogleDriveFileType.gif;
      case 'doc':
        return GoogleDriveFileType.doc;
      case 'docx':
        return GoogleDriveFileType.docx;
      case 'txt':
        return GoogleDriveFileType.txt;
      case 'json':
        return GoogleDriveFileType.json;
      case 'dwg':
        return GoogleDriveFileType.dwg;
      case 'dxf':
        return GoogleDriveFileType.dxf;
      case 'dwf':
        return GoogleDriveFileType.dwf;
      default:
        return GoogleDriveFileType.unknown;
    }
  }

  static GoogleDriveFileType fromFileName(String fileName) {
    final extension = fileName.split('.').last;
    return fromExtension(extension);
  }
}
