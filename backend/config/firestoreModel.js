const {
  db,
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
} = require('./firebase');
const bcrypt = require('bcryptjs');

// Global registry of models for population
const modelRegistry = {};

// Helper: recursively strip undefined values because Firestore throws on undefined
function sanitizeForFirestore(obj) {
  if (obj === null || obj === undefined) return null;
  if (typeof obj !== 'object') return obj;
  if (obj instanceof Date || obj instanceof RegExp) return obj;
  if (Array.isArray(obj)) {
    return obj.map((item) => (item === undefined ? null : sanitizeForFirestore(item)));
  }
  const clean = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      clean[k] = sanitizeForFirestore(v);
    }
  }
  return clean;
}

// Helper: match document against MongoDB-style filter
function matchesFilter(docData, filter) {
  if (!filter || Object.keys(filter).length === 0) return true;

  for (const key of Object.keys(filter)) {
    if (key === '$or') {
      const orList = filter.$or;
      if (!Array.isArray(orList) || orList.length === 0) continue;
      const matched = orList.some((subFilter) => matchesFilter(docData, subFilter));
      if (!matched) return false;
      continue;
    }

    if (key === '$and') {
      const andList = filter.$and;
      if (!Array.isArray(andList) || andList.length === 0) continue;
      const matched = andList.every((subFilter) => matchesFilter(docData, subFilter));
      if (!matched) return false;
      continue;
    }

    const filterVal = filter[key];
    let docVal = docData[key];

    // Special case for ID lookups
    if (key === '_id' || key === 'id') {
      docVal = String(docData._id || docData.id || '');
    }

    // Check operator conditions
    if (filterVal && typeof filterVal === 'object' && !(filterVal instanceof RegExp) && !(filterVal instanceof Date)) {
      if ('$in' in filterVal) {
        const inArray = Array.isArray(filterVal.$in) ? filterVal.$in : [filterVal.$in];
        const hasMatch = inArray.some((target) => {
          if (target instanceof RegExp) {
            return target.test(String(docVal || ''));
          }
          return String(target) === String(docVal);
        });
        if (!hasMatch) return false;
        continue;
      }

      if ('$nin' in filterVal) {
        const inArray = Array.isArray(filterVal.$nin) ? filterVal.$nin : [filterVal.$nin];
        const hasMatch = inArray.some((target) => String(target) === String(docVal));
        if (hasMatch) return false;
        continue;
      }

      if ('$regex' in filterVal) {
        try {
          const rawReg = filterVal.$regex;
          const reg = rawReg instanceof RegExp ? rawReg : new RegExp(String(rawReg), filterVal.$options || '');
          if (!reg.test(String(docVal || ''))) return false;
        } catch {
          return false;
        }
        continue;
      }

      if ('$gt' in filterVal) {
        if (!(Number(docVal) > Number(filterVal.$gt))) return false;
        continue;
      }

      if ('$gte' in filterVal) {
        if (!(Number(docVal) >= Number(filterVal.$gte))) return false;
        continue;
      }

      if ('$lt' in filterVal) {
        if (!(Number(docVal) < Number(filterVal.$lt))) return false;
        continue;
      }

      if ('$lte' in filterVal) {
        if (!(Number(docVal) <= Number(filterVal.$lte))) return false;
        continue;
      }

      if ('$ne' in filterVal) {
        if (String(docVal) === String(filterVal.$ne)) return false;
        continue;
      }

      continue;
    }

    if (filterVal instanceof RegExp) {
      if (!filterVal.test(String(docVal || ''))) return false;
      continue;
    }

    if (typeof filterVal === 'boolean') {
      if (Boolean(docVal) !== filterVal) return false;
      continue;
    }

    if (typeof filterVal === 'number') {
      if (Number(docVal) !== filterVal) return false;
      continue;
    }

    if (String(docVal || '').toLowerCase() !== String(filterVal || '').toLowerCase()) {
      return false;
    }
  }

  return true;
}

// Wrap a raw data object into a model instance
function wrapInstance(data, collectionName, modelRef) {
  if (!data) return null;

  const id = data._id || data.id ? String(data._id || data.id) : null;
  const instance = {
    ...data,
  };

  if (id) {
    instance._id = id;
    instance.id = id;
  }

  // Attach .save() method
  instance.save = async function (options = {}) {
    // If user model and password modified, hash it
    if (collectionName === 'users' && this.password && !this.password.startsWith('$2a$') && !this.password.startsWith('$2b$')) {
      const salt = await bcrypt.genSalt(10);
      this.password = await bcrypt.hash(this.password, salt);
    }
    this.updatedAt = new Date().toISOString();

    const dataToSave = { ...this };
    delete dataToSave.save;
    delete dataToSave.matchPassword;
    delete dataToSave.toObject;
    delete dataToSave.toJSON;

    const cleanedData = sanitizeForFirestore(dataToSave);

    if (!this._id && !this.id) {
      // New document creation
      cleanedData.createdAt = cleanedData.createdAt || new Date().toISOString();
      const colRef = collection(db, collectionName);
      const newDocRef = await addDoc(colRef, cleanedData);
      this._id = newDocRef.id;
      this.id = newDocRef.id;
    } else {
      const docId = String(this._id || this.id);
      const docRef = doc(db, collectionName, docId);
      await setDoc(docRef, cleanedData, { merge: true });
    }

    return this;
  };

  // Attach .matchPassword for users
  if (collectionName === 'users') {
    instance.matchPassword = async function (enteredPassword) {
      if (!this.password) return false;
      if (this.password === enteredPassword) return true;
      try {
        return await bcrypt.compare(enteredPassword, this.password);
      } catch {
        return false;
      }
    };
  }

  instance.toObject = function () {
    const copy = { ...this };
    delete copy.save;
    delete copy.matchPassword;
    delete copy.toObject;
    delete copy.toJSON;
    return copy;
  };

  instance.toJSON = instance.toObject;

  return instance;
}

// Chainable Query Builder
class FirestoreQuery {
  constructor(collectionName, filter = {}, isSingle = false, modelRef = null) {
    this.collectionName = collectionName;
    this.filter = filter;
    this.isSingle = isSingle;
    this.modelRef = modelRef;
    this._sort = null;
    this._skip = 0;
    this._limit = null;
    this._populates = [];
    this._selects = [];
    this._includePassword = false;
  }

  sort(sortCriteria) {
    this._sort = sortCriteria;
    return this;
  }

  skip(n) {
    this._skip = Number(n) || 0;
    return this;
  }

  limit(n) {
    this._limit = Number(n) || null;
    return this;
  }

  populate(pathOrObj, selectFields) {
    if (typeof pathOrObj === 'string') {
      this._populates.push({ path: pathOrObj, select: selectFields });
    } else if (typeof pathOrObj === 'object') {
      this._populates.push(pathOrObj);
    }
    return this;
  }

  select(fields) {
    if (typeof fields === 'string') {
      const parts = fields.split(' ').map((p) => p.trim()).filter(Boolean);
      for (const part of parts) {
        if (part === '+password') {
          this._includePassword = true;
        } else {
          this._selects.push(part);
        }
      }
    }
    return this;
  }

  async execute() {
    // 1. Fetch from Firestore collection
    const colRef = collection(db, this.collectionName);
    const snap = await getDocs(colRef);

    let docs = [];
    snap.forEach((d) => {
      const data = d.data();
      docs.push({ id: d.id, _id: d.id, ...data });
    });

    // 2. Filter matching documents
    let matched = docs.filter((item) => matchesFilter(item, this.filter));

    // 3. Sort
    if (this._sort) {
      let sortKey = null;
      let sortDir = -1; // default desc

      if (typeof this._sort === 'string') {
        const trimmed = this._sort.trim();
        if (trimmed.startsWith('-')) {
          sortKey = trimmed.slice(1);
          sortDir = -1;
        } else {
          sortKey = trimmed;
          sortDir = 1;
        }
      } else if (typeof this._sort === 'object') {
        const firstKey = Object.keys(this._sort)[0];
        if (firstKey) {
          sortKey = firstKey;
          sortDir = this._sort[firstKey] === -1 || this._sort[firstKey] === 'desc' ? -1 : 1;
        }
      }

      if (sortKey) {
        matched.sort((a, b) => {
          let valA = a[sortKey] ?? '';
          let valB = b[sortKey] ?? '';
          if (typeof valA === 'number' && typeof valB === 'number') {
            return sortDir === 1 ? valA - valB : valB - valA;
          }
          const strA = String(valA ?? '');
          const strB = String(valB ?? '');
          return sortDir === 1 ? strA.localeCompare(strB) : strB.localeCompare(strA);
        });
      }
    }

    // 4. Skip & Limit
    if (this.isSingle) {
      if (matched.length === 0) return null;
      matched = [matched[0]];
    } else {
      if (this._skip > 0) {
        matched = matched.slice(this._skip);
      }
      if (this._limit !== null && this._limit !== undefined) {
        matched = matched.slice(0, this._limit);
      }
    }

    // 5. Wrap instances
    let results = matched.map((item) => wrapInstance(item, this.collectionName, this.modelRef));

    // 6. Handle Population
    if (this._populates.length > 0) {
      for (const pop of this._populates) {
        const path = pop.path;
        const select = pop.select;
        const subPopulate = pop.populate;

        for (const item of results) {
          const refId = item[path];
          if (!refId) continue;

          // Determine target model
          let targetModel = null;
          if (path === 'instructor' || path === 'student' || path === 'user') {
            targetModel = modelRegistry['users'];
          } else if (path === 'course') {
            targetModel = modelRegistry['courses'];
          } else if (path === 'module') {
            targetModel = modelRegistry['modules'];
          } else if (path === 'lesson' || path === 'lastAccessedLesson') {
            targetModel = modelRegistry['lessons'];
          } else if (path === 'certificate') {
            targetModel = modelRegistry['certificates'];
          } else if (path === 'assignment') {
            targetModel = modelRegistry['assignments'];
          } else if (path === 'quiz') {
            targetModel = modelRegistry['quizzes'];
          }

          if (targetModel) {
            let populatedDoc = await targetModel.findById(refId);
            if (populatedDoc) {
              if (select && typeof select === 'string') {
                const fields = select.split(' ').filter(Boolean);
                const projected = { _id: populatedDoc._id, id: populatedDoc.id };
                fields.forEach((f) => {
                  if (populatedDoc[f] !== undefined) projected[f] = populatedDoc[f];
                });
                populatedDoc = projected;
              }

              if (subPopulate) {
                // Nested populate if needed
                const subPath = subPopulate.path;
                if (populatedDoc[subPath]) {
                  const subTarget = subPath === 'instructor' ? modelRegistry['users'] : null;
                  if (subTarget) {
                    populatedDoc[subPath] = await subTarget.findById(populatedDoc[subPath]);
                  }
                }
              }

              item[path] = populatedDoc;
            }
          }
        }
      }
    }

    // 7. Remove sensitive fields like password unless explicitly requested
    if (this.collectionName === 'users' && !this._includePassword) {
      results.forEach((u) => {
        delete u.password;
      });
    }

    return this.isSingle ? results[0] || null : results;
  }

  // Make awaitable (Promise-like)
  then(resolve, reject) {
    return this.execute().then(resolve, reject);
  }

  catch(reject) {
    return this.execute().catch(reject);
  }
}

// Factory to create a Firestore-backed Model (callable with `new Model(data)`)
function createFirestoreModel(collectionName, customMethods = {}) {
  function Model(data = {}) {
    return wrapInstance(data, collectionName, Model);
  }

  Model.collectionName = collectionName;

  Model.find = function (filter = {}) {
    return new FirestoreQuery(collectionName, filter, false, Model);
  };

  Model.findOne = function (filter = {}) {
    return new FirestoreQuery(collectionName, filter, true, Model);
  };

  Model.findById = function (id) {
    if (!id) return new FirestoreQuery(collectionName, { _id: '__none__' }, true, Model);
    return new FirestoreQuery(collectionName, { _id: String(id) }, true, Model);
  };

  Model.create = async function (data) {
    const colRef = collection(db, collectionName);
    const isArray = Array.isArray(data);
    const items = isArray ? data : [data];
    const created = [];

    for (const item of items) {
      const payload = {
        ...item,
        createdAt: item.createdAt || new Date().toISOString(),
        updatedAt: item.updatedAt || new Date().toISOString(),
      };

      // If user and password not hashed yet
      if (collectionName === 'users' && payload.password && !payload.password.startsWith('$2a$') && !payload.password.startsWith('$2b$')) {
        const salt = await bcrypt.genSalt(10);
        payload.password = await bcrypt.hash(payload.password, salt);
      }

      const cleanPayload = sanitizeForFirestore(payload);
      const docRef = await addDoc(colRef, cleanPayload);
      created.push(wrapInstance({ _id: docRef.id, id: docRef.id, ...cleanPayload }, collectionName, Model));
    }

    return isArray ? created : created[0];
  };

  Model.findByIdAndUpdate = async function (id, updateData, options = {}) {
    if (!id) return null;
    const docRef = doc(db, collectionName, String(id));
    const existingSnap = await getDoc(docRef);
    if (!existingSnap.exists()) return null;

    const existingData = existingSnap.data();

    let finalUpdate = { ...updateData };

    if (updateData.$inc) {
      for (const [k, v] of Object.entries(updateData.$inc)) {
        finalUpdate[k] = (existingData[k] || 0) + Number(v);
      }
      delete finalUpdate.$inc;
    }

    if (updateData.$set) {
      Object.assign(finalUpdate, updateData.$set);
      delete finalUpdate.$set;
    }

    finalUpdate.updatedAt = new Date().toISOString();
    const cleanFinalUpdate = sanitizeForFirestore(finalUpdate);

    await updateDoc(docRef, cleanFinalUpdate);
    const updatedSnap = await getDoc(docRef);
    return wrapInstance({ _id: id, id, ...updatedSnap.data() }, collectionName, Model);
  };

  Model.findOneAndUpdate = async function (filter, updateData, options = {}) {
    const query = new FirestoreQuery(collectionName, filter, true, Model);
    const existing = await query.execute();
    if (!existing) return null;
    return await Model.findByIdAndUpdate(existing._id, updateData, options);
  };

  Model.findByIdAndDelete = async function (id) {
    if (!id) return null;
    const docRef = doc(db, collectionName, String(id));
    const existingSnap = await getDoc(docRef);
    if (!existingSnap.exists()) return null;
    const data = { _id: id, id, ...existingSnap.data() };
    await deleteDoc(docRef);
    return wrapInstance(data, collectionName, Model);
  };

  Model.deleteOne = async function (filter) {
    const query = new FirestoreQuery(collectionName, filter, true, Model);
    const match = await query.execute();
    if (!match) return { deletedCount: 0 };
    await deleteDoc(doc(db, collectionName, match._id));
    return { deletedCount: 1 };
  };

  Model.deleteMany = async function (filter = {}) {
    const query = new FirestoreQuery(collectionName, filter, false, Model);
    const matches = await query.execute();
    for (const m of matches) {
      await deleteDoc(doc(db, collectionName, m._id));
    }
    return { deletedCount: matches.length };
  };

  Model.countDocuments = async function (filter = {}) {
    const query = new FirestoreQuery(collectionName, filter, false, Model);
    const matches = await query.execute();
    return matches.length;
  };

  Model.aggregate = async function (pipeline = []) {
    const colRef = collection(db, collectionName);
    const snap = await getDocs(colRef);
    let docs = [];
    snap.forEach((d) => docs.push({ _id: d.id, id: d.id, ...d.data() }));

    for (const stage of pipeline) {
      if (stage.$match) {
        docs = docs.filter((item) => matchesFilter(item, stage.$match));
      }

      if (stage.$group) {
        const groupConfig = stage.$group;
        const groupKey = groupConfig._id;
        const grouped = {};

        for (const item of docs) {
          let keyVal = null;
          if (groupKey && typeof groupKey === 'string' && groupKey.startsWith('$')) {
            keyVal = item[groupKey.slice(1)] || null;
          }

          const k = String(keyVal);
          if (!grouped[k]) {
            grouped[k] = { _id: keyVal, items: [] };
            for (const [prop, expr] of Object.entries(groupConfig)) {
              if (prop === '_id') continue;
              if (expr.$sum !== undefined) grouped[k][prop] = 0;
            }
          }

          grouped[k].items.push(item);

          for (const [prop, expr] of Object.entries(groupConfig)) {
            if (prop === '_id') continue;
            if (expr.$sum !== undefined) {
              if (typeof expr.$sum === 'number') {
                grouped[k][prop] += expr.$sum;
              } else if (typeof expr.$sum === 'string' && expr.$sum.startsWith('$')) {
                const fieldName = expr.$sum.slice(1);
                grouped[k][prop] += Number(item[fieldName] || 0);
              }
            }
          }
        }

        docs = Object.values(grouped).map((g) => {
          const out = { ...g };
          delete out.items;
          return out;
        });
      }

      if (stage.$sort) {
        const sortKey = Object.keys(stage.$sort)[0];
        const sortDir = stage.$sort[sortKey] === 1 ? 1 : -1;
        docs.sort((a, b) => {
          let valA = a[sortKey] ?? 0;
          let valB = b[sortKey] ?? 0;
          return sortDir === 1 ? valA - valB : valB - valA;
        });
      }

      if (stage.$limit) {
        docs = docs.slice(0, stage.$limit);
      }
    }

    return docs;
  };

  // Attach any custom methods passed
  Object.assign(Model, customMethods);

  // Register in model registry
  modelRegistry[collectionName] = Model;

  return Model;
}

module.exports = {
  createFirestoreModel,
  modelRegistry,
};
