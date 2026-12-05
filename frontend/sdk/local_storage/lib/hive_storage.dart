import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:material_ui/material_ui.dart' show WidgetsFlutterBinding;
import 'package:hive/hive.dart';
import 'package:path/path.dart';
import 'package:path_provider/path_provider.dart';

class HiveStorage {
  static const defaultBoxName = 'HiveStorage';

  /// Opens a box. Convenience pass through to [Hive.openBox].
  ///
  /// If the box is already open, the instance is returned and all provided parameters are being ignored.
  static Future<Box<Map<dynamic, dynamic>?>> openBox(String boxName, {String? path}) async {
    return await Hive.openBox<Map<dynamic, dynamic>?>(boxName, path: path);
  }

  /// Convenience factory for `HiveStorage(await openBox(boxName ?? 'Name of Box', path: path))`
  ///
  /// [boxName]  defaults to [defaultBoxName], [path] is optional.
  /// For full configuration of a [Box] use [HiveStorage()] in tandem with [openBox] / [Hive.openBox]
  static Future<HiveStorage> open({
    String boxName = defaultBoxName,
    String? path,
  }) async =>
      HiveStorage(await openBox(boxName, path: path));

  /// Init Hive on specific Path
  static void init({required String onPath}) => Hive.init(onPath);

  /// Direct access to the underlying [Box].
  ///
  /// **WARNING**: Directly editing the contents of the store will not automatically
  /// rebroadcast operations.
  final Box<Map<dynamic, dynamic>?> box;

  /// Creates a HiveStorage initialized with the given [box], defaulting to `Hive.box(defaultBoxName)`
  ///
  /// **N.B.**: [box] must already be [opened] with either [openBox], [open], or `initHive``.
  ///
  /// [opened]: https://docs.hivedb.dev/#/README?id=open-a-box
  HiveStorage([Box<Map<dynamic, dynamic>?>? box]) : box = box ?? Hive.box<Map<dynamic, dynamic>?>(defaultBoxName);
  Map<String, dynamic>? get(String dataId) {
    final result = box.get(dataId);
    if (result == null) return null;
    return _transformMap(result);
  }

  Future<void> put(String dataId, Map<String, dynamic>? value) async {
    await box.put(dataId, value);
  }

  Future<void> putAll(Map<String, Map<String, dynamic>?> data) async {
    await box.putAll(data);
  }

  Future<void> delete(String dataId) async {
    await box.delete(dataId);
  }

  Map<String, Map<String, dynamic>?> toMap() => Map.unmodifiable(box.toMap());
  Future<void> reset() => box.clear();
}

Map<String, dynamic> _transformMap(Map<dynamic, dynamic> map) => Map<String, dynamic>.from(
      {
        for (var entry in map.entries) entry.key: _transformAny(entry.value),
      },
    );

dynamic _transformAny(dynamic object) {
  if (object is Map) {
    return _transformMap(object);
  }
  if (object is List) {
    return _transformList(object);
  }
  return object;
}

List<dynamic> _transformList(List<dynamic> list) => List<dynamic>.from(
      [
        for (var element in list) _transformAny(element),
      ],
    );

Future<void> initHive({String? subDir, Iterable<String> boxes = const [HiveStorage.defaultBoxName]}) async {
  WidgetsFlutterBinding.ensureInitialized();
  if (!kIsWeb) {
    var appDir = await getApplicationDocumentsDirectory();
    var path = appDir.path;
    if (subDir != null) {
      path = join(path, subDir);
    }
    HiveStorage.init(onPath: path);
  }
  final futures = boxes.map((String name) => HiveStorage.open(boxName: name));
  await Future.wait(futures);
}
